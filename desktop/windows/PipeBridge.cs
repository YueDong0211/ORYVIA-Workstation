// PipeBridge.cs - the shell's client for the engine's named pipe (WP-45a, pipe transport only).
// Each request is one HTTP/1.1 message on a new pipe connection, with the per-launch token.
// Every read and write has a timeout; a stalled engine or page cannot hold the window for ever.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Pipes;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Oryvia.Desktop
{
    /// <summary>A response whose body is still on the pipe.</summary>
    internal sealed class PipeResponse
    {
        public int Status;
        public string Reason = "";
        public string HeaderText = "";
        public string ContentType = "";
        public Stream Body;
        /// <summary>Milliseconds the pipe connect took (waiting for a free engine instance shows here).</summary>
        public long ConnectMs;
    }

    internal sealed class PipeBridge
    {
        internal const string Origin = "https://workstation.oryvia.example";
        internal const string VirtualHost = "workstation.oryvia.example";
        internal const string TokenHeader = "X-Oryvia-Bridge-Token";
        internal const int ConnectTimeoutMs = 10000;
        internal const int WriteTimeoutMs = 60000;
        internal const int HeadTimeoutMs = 900000;
        internal const int IdleTimeoutMs = 120000;
        private const int MaxHeadBytes = 65536;
        private static readonly Encoding Latin1 = Encoding.GetEncoding(28591);
        private static readonly string[] RequestSkip = { "host", "connection", "content-length", "accept-encoding", "transfer-encoding", "keep-alive", "proxy-connection", "x-oryvia-bridge-token" };
        private static readonly string[] ResponseSkip = { "connection", "transfer-encoding", "keep-alive" };

        internal readonly string PipeName;
        private readonly string token;

        internal PipeBridge(string pipeName, string token)
        {
            PipeName = pipeName;
            this.token = token;
        }

        /// <summary>Asks the engine who it is. Returns the identity object, or null.</summary>
        internal Dictionary<string, object> Identity()
        {
            PipeResponse response = Forward("GET", "/api/identity", new List<KeyValuePair<string, string>>(), null, null);
            try
            {
                if (response.Status != 200) return null;
                var text = new StreamReader(response.Body, Encoding.UTF8).ReadToEnd();
                return new JavaScriptSerializer().DeserializeObject(text) as Dictionary<string, object>;
            }
            finally
            {
                response.Body.Dispose();
            }
        }

        /// <summary>
        /// One request to the engine. Blocks; call it from a worker thread. The returned body is
        /// still on the pipe; dispose the response to release the connection.
        /// </summary>
        internal PipeResponse Forward(string method, string target, IList<KeyValuePair<string, string>> headers,
            byte[] body, Action<long, long> bodyProgress)
        {
            var pipe = new NamedPipeClientStream(".", PipeName, PipeDirection.InOut, PipeOptions.Asynchronous,
                TokenImpersonationLevel.Identification);
            bool handedOff = false;
            try
            {
                var connectClock = System.Diagnostics.Stopwatch.StartNew();
                pipe.Connect(ConnectTimeoutMs);
                long connectMs = connectClock.ElapsedMilliseconds;
                WriteRequest(pipe, method, target, headers, body, bodyProgress);
                ResponseHead head = ReadHead(pipe);
                var response = new PipeResponse();
                response.ConnectMs = connectMs;
                response.Status = head.Status;
                response.Reason = head.Reason;
                response.HeaderText = head.HeaderText;
                response.ContentType = head.ContentType;
                response.Body = new PipeBody(pipe, head.Leftover, head.ContentLength);
                handedOff = true;
                return response;
            }
            finally
            {
                if (!handedOff) pipe.Dispose();
            }
        }

        private void WriteRequest(Stream pipe, string method, string target, IList<KeyValuePair<string, string>> headers,
            byte[] body, Action<long, long> bodyProgress)
        {
            var text = new StringBuilder();
            text.Append(method).Append(' ').Append(target).Append(" HTTP/1.1\r\n");
            text.Append("Host: ").Append(VirtualHost).Append("\r\n");
            text.Append(TokenHeader).Append(": ").Append(token).Append("\r\n");
            foreach (KeyValuePair<string, string> header in headers)
            {
                if (Array.IndexOf(RequestSkip, header.Key.ToLowerInvariant()) >= 0) continue;
                text.Append(header.Key).Append(": ").Append(header.Value).Append("\r\n");
            }
            if (body != null) text.Append("Content-Length: ").Append(body.Length.ToString(System.Globalization.CultureInfo.InvariantCulture)).Append("\r\n");
            text.Append("Connection: close\r\n\r\n");
            byte[] head = Latin1.GetBytes(text.ToString());
            WriteAll(pipe, head, 0, head.Length, null);
            if (body != null && body.Length > 0) WriteAll(pipe, body, 0, body.Length, bodyProgress);
        }

        // Each write has its own timeout; the engine must drain the pipe within WriteTimeoutMs.
        private static void WriteAll(Stream pipe, byte[] data, int offset, int count, Action<long, long> progress)
        {
            const int piece = 65536;
            int done = 0;
            while (done < count)
            {
                int n = Math.Min(piece, count - done);
                Task write = pipe.WriteAsync(data, offset + done, n);
                if (!write.Wait(WriteTimeoutMs)) throw new TimeoutException("The engine did not take the request in time.");
                done += n;
                if (progress != null) progress(done, count);
            }
            Task flush = pipe.FlushAsync();
            if (!flush.Wait(WriteTimeoutMs)) throw new TimeoutException("The engine did not take the request in time.");
        }

        private sealed class ResponseHead
        {
            public int Status;
            public string Reason = "";
            public string HeaderText = "";
            public string ContentType = "";
            public long ContentLength = -1;
            public byte[] Leftover = new byte[0];
        }

        private static ResponseHead ReadHead(Stream pipe)
        {
            var raw = new MemoryStream();
            var buffer = new byte[8192];
            int headEnd = -1;
            while (headEnd < 0)
            {
                Task<int> read = pipe.ReadAsync(buffer, 0, buffer.Length);
                if (!read.Wait(HeadTimeoutMs)) throw new TimeoutException("The engine did not answer in time.");
                int n = read.Result;
                if (n <= 0) throw new IOException("The engine closed the connection before answering.");
                raw.Write(buffer, 0, n);
                headEnd = IndexOfHeadEnd(raw.GetBuffer(), (int)raw.Length);
                if (headEnd < 0 && raw.Length > MaxHeadBytes) throw new IOException("The engine's response head is too large.");
            }
            byte[] all = raw.ToArray();
            string[] lines = Latin1.GetString(all, 0, headEnd).Split(new string[] { "\r\n" }, StringSplitOptions.None);
            string[] status = lines[0].Split(new char[] { ' ' }, 3);
            var head = new ResponseHead();
            head.Status = int.Parse(status[1], System.Globalization.CultureInfo.InvariantCulture);
            head.Reason = status.Length > 2 ? status[2] : "";
            var text = new StringBuilder();
            for (int i = 1; i < lines.Length; i++)
            {
                if (lines[i].Length == 0) break;
                int colon = lines[i].IndexOf(':');
                if (colon <= 0) continue;
                string name = lines[i].Substring(0, colon).Trim();
                string value = lines[i].Substring(colon + 1).Trim();
                string lower = name.ToLowerInvariant();
                if (lower == "content-length") head.ContentLength = long.Parse(value, System.Globalization.CultureInfo.InvariantCulture);
                if (lower == "content-type") head.ContentType = value;
                if (Array.IndexOf(ResponseSkip, lower) < 0) text.Append(name).Append(": ").Append(value).Append("\r\n");
            }
            head.HeaderText = text.ToString();
            int leftover = all.Length - (headEnd + 4);
            head.Leftover = new byte[leftover];
            Array.Copy(all, headEnd + 4, head.Leftover, 0, leftover);
            return head;
        }

        // Index of the CRLFCRLF that ends the head, or -1.
        private static int IndexOfHeadEnd(byte[] data, int length)
        {
            for (int i = 0; i + 3 < length; i++)
                if (data[i] == 13 && data[i + 1] == 10 && data[i + 2] == 13 && data[i + 3] == 10) return i;
            return -1;
        }
    }

    /// <summary>The response body: leftover bytes first, then the pipe, with an idle timeout per read.</summary>
    internal sealed class PipeBody : Stream
    {
        private readonly NamedPipeClientStream pipe;
        private byte[] leftover;
        private int leftoverPosition;
        private long remaining;

        public PipeBody(NamedPipeClientStream pipe, byte[] leftover, long contentLength)
        {
            this.pipe = pipe;
            this.leftover = leftover ?? new byte[0];
            remaining = contentLength;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            if (remaining == 0) return 0;
            if (leftoverPosition < leftover.Length)
            {
                int take = Math.Min(count, leftover.Length - leftoverPosition);
                if (remaining > 0 && take > remaining) take = (int)remaining;
                Array.Copy(leftover, leftoverPosition, buffer, offset, take);
                leftoverPosition += take;
                if (remaining > 0) remaining -= take;
                return take;
            }
            int want = count;
            if (remaining > 0 && want > remaining) want = (int)remaining;
            Task<int> read;
            try { read = pipe.ReadAsync(buffer, offset, want); }
            catch (ObjectDisposedException) { remaining = 0; return 0; }
            bool finished;
            try { finished = read.Wait(PipeBridge.IdleTimeoutMs); }
            catch (AggregateException) { remaining = 0; return 0; }
            if (!finished)
            {
                Dispose();
                throw new TimeoutException("The engine stopped sending.");
            }
            int n = read.Result;
            if (n <= 0) { remaining = 0; return 0; }
            if (remaining > 0) remaining -= n;
            return n;
        }

        public override bool CanRead { get { return true; } }
        public override bool CanSeek { get { return false; } }
        public override bool CanWrite { get { return false; } }
        public override long Length { get { throw new NotSupportedException(); } }
        public override long Position { get { throw new NotSupportedException(); } set { throw new NotSupportedException(); } }
        public override void Flush() { }
        public override long Seek(long offset, SeekOrigin origin) { throw new NotSupportedException(); }
        public override void SetLength(long value) { throw new NotSupportedException(); }
        public override void Write(byte[] buffer, int offset, int count) { throw new NotSupportedException(); }

        /// <summary>Closing the pipe also ends a read that is waiting on it (used to abort a stream).</summary>
        protected override void Dispose(bool disposing)
        {
            if (disposing) pipe.Dispose();
            base.Dispose(disposing);
        }
    }
}
