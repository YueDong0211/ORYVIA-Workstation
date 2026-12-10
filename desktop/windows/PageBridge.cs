// PageBridge.cs - the page side of the pipe transport (WP-45a). Contract: handoff_20261129\reviews\wp45_transport_contract.md
// Ordinary requests for the virtual host go to the engine through ForwardRequest. Page messages
// (stream, abort, save) are validated here and answered only through the contract's message shapes.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace Oryvia.Desktop
{
    /// <summary>A page message that breaks the contract. Reason is one of the contract's rejection codes.</summary>
    internal sealed class ContractViolation : Exception
    {
        internal readonly string Reason;
        internal ContractViolation(string reason) : base(reason) { Reason = reason; }
    }

    /// <summary>Per request, in milliseconds from the request's entry: each phase's wait for a worker and its duration.</summary>
    internal sealed class RequestTiming
    {
        public long ForwardQueueMs;
        public long ForwardMs;
        public long BodyQueueMs;
    }

    /// <summary>One response body handed to WebView2: its size, the request's phases, and when WebView2 read it.</summary>
    internal sealed class HandoffRecord
    {
        public string Path = "";
        public long Bytes;
        public double BufferMs;
        public double HandedMs;
        public double? FirstReadWaitMs;
        public double? ReadEndMs;
        public long ForwardQueueMs;
        public long ForwardMs;
        public long BodyQueueMs;
    }

    /// <summary>The buffered body WebView2 reads. Records when WebView2 first read it and when it reached the end.</summary>
    internal sealed class HandoffStream : Stream
    {
        private readonly Stream inner;
        private readonly HandoffRecord record;
        private readonly Stopwatch clock;

        internal HandoffStream(Stream inner, HandoffRecord record, Stopwatch clock)
        {
            this.inner = inner;
            this.record = record;
            this.clock = clock;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            lock (record)
            {
                if (!record.FirstReadWaitMs.HasValue) record.FirstReadWaitMs = clock.Elapsed.TotalMilliseconds - record.HandedMs;
            }
            int n = inner.Read(buffer, offset, count);
            if (n <= 0)
            {
                lock (record) record.ReadEndMs = clock.Elapsed.TotalMilliseconds - record.HandedMs;
            }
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

        protected override void Dispose(bool disposing)
        {
            if (disposing) inner.Dispose();
            base.Dispose(disposing);
        }
    }

    internal sealed class PageBridge
    {
        private const int MaxStreams = 8;
        private const int MaxHeaders = 32;
        private const int MaxHeaderValue = 4096;
        private const int MaxBodyBytes = 16 * 1024 * 1024;
        // A response is read off the pipe into memory up to this size, into a temporary file above it.
        private const int MaxBufferedBytes = 32 * 1024 * 1024;
        private readonly Stopwatch pageClock = Stopwatch.StartNew();
        /// <summary>Every buffered response body, with its timing. Written from worker threads; read under lock(Handoffs).</summary>
        internal readonly List<HandoffRecord> Handoffs = new List<HandoffRecord>();
        private const int MaxPath = 2048;
        private const int MaxSuggestedName = 180;
        private const int Piece = 65536;
        private static readonly Regex IdPattern = new Regex("^[A-Za-z0-9_-]{1,64}$");
        private static readonly Regex HeaderNamePattern = new Regex("^[A-Za-z0-9-]{1,64}$");
        private static readonly string[] ForbiddenHeaders = { "host", "connection", "content-length", "accept-encoding", "transfer-encoding", "keep-alive", "proxy-connection", "upgrade", "te", "trailer", "x-oryvia-bridge-token" };
        private static readonly char[] BadNameChars = { '\\', '/', ':', '*', '?', '"', '<', '>', '|' };

        /// <summary>Self-test only: the folder the Save As dialog opens in. Null in normal use (the dialog's own default).</summary>
        internal static string SaveInitialFolder;

        private readonly PipeBridge bridge;
        private readonly Form owner;
        private readonly Dictionary<string, StreamJob> streams = new Dictionary<string, StreamJob>();
        private readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        private bool saveBusy;

        internal PageBridge(PipeBridge bridge, Form owner)
        {
            this.bridge = bridge;
            this.owner = owner;
        }

        /// <summary>Every ordinary response the engine gave the page: path and status. Used by the self-test.</summary>
        internal readonly List<KeyValuePair<string, int>> Responses = new List<KeyValuePair<string, int>>();
        /// <summary>Self-test: how long the engine took to answer each ordinary request (path, milliseconds to the response head).</summary>
        internal readonly List<KeyValuePair<string, long>> ResponseMs = new List<KeyValuePair<string, long>>();
        /// <summary>Every page message and what happened to it (accepted op, or the rejection reason). Used by the self-test.</summary>
        internal readonly List<string> MessageLog = new List<string>();
        /// <summary>Raised on the UI thread when a save ends: status, target path, bytes.</summary>
        internal event Action<string, string, long> SaveFinished;

        private sealed class StreamJob
        {
            public string Id;
            public CoreWebView2 Core;
            public PipeResponse Response;
            public bool Aborted;
            public bool Done;
        }

        /// <summary>
        /// Runs blocking pipe work on its own thread, not on a thread-pool worker. The pipe's async reads complete on pool
        /// threads, so workers blocked in waits starved them: requests then sat in the queue for seconds (measured).
        /// </summary>
        internal static Task<T> Blocking<T>(Func<T> work)
        {
            return Task.Factory.StartNew(work, System.Threading.CancellationToken.None, TaskCreationOptions.LongRunning, TaskScheduler.Default);
        }

        // ---------------------------------------------------------------- buffered bodies

        /// <summary>
        /// Reads the response to its end off the pipe: memory up to MaxBufferedBytes, a temporary file above it. The pipe
        /// instance is released before this returns, whatever WebView2 does with the copy.
        /// </summary>
        private HandoffStream ReadWholeBody(PipeResponse answer, string path, RequestTiming timing)
        {
            var read = Stopwatch.StartNew();
            MemoryStream memory = new MemoryStream();
            FileStream file = null;
            long total = 0;
            var chunk = new byte[65536];
            try
            {
                while (true)
                {
                    int n = answer.Body.Read(chunk, 0, chunk.Length);
                    if (n <= 0) break;
                    if (file == null && total + n > MaxBufferedBytes)
                    {
                        file = new FileStream(Path.Combine(Path.GetTempPath(), "oryvia-body-" + Guid.NewGuid().ToString("N") + ".tmp"),
                            FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None, 65536, FileOptions.DeleteOnClose);
                        file.Write(memory.GetBuffer(), 0, (int)memory.Length);
                        memory.Dispose();
                        memory = null;
                    }
                    if (file != null) file.Write(chunk, 0, n); else memory.Write(chunk, 0, n);
                    total += n;
                }
            }
            catch
            {
                if (file != null) file.Dispose();
                throw;
            }
            finally
            {
                answer.Body.Dispose();
            }
            Stream body;
            if (file != null)
            {
                file.Position = 0;
                body = file;
            }
            else
            {
                body = new MemoryStream(memory.ToArray(), false);
                memory.Dispose();
            }
            var record = new HandoffRecord
            {
                Path = path, Bytes = total, BufferMs = read.Elapsed.TotalMilliseconds, HandedMs = pageClock.Elapsed.TotalMilliseconds,
                ForwardQueueMs = timing.ForwardQueueMs, ForwardMs = timing.ForwardMs, BodyQueueMs = timing.BodyQueueMs
            };
            lock (Handoffs) Handoffs.Add(record);
            return new HandoffStream(body, record, pageClock);
        }

        /// <summary>The slowest handoffs, for the self-test report: when WebView2 first read each body and when it finished.</summary>
        internal List<string> HandoffSummary(int count)
        {
            var lines = new List<string>();
            lock (Handoffs)
            {
                var copy = new List<HandoffRecord>(Handoffs);
                // The slowest before handoff first: queue, forward and body read; then WebView2's own wait.
                copy.Sort((a, b) => (b.ForwardQueueMs + b.ForwardMs + b.BodyQueueMs + b.BufferMs).CompareTo(a.ForwardQueueMs + a.ForwardMs + a.BodyQueueMs + a.BufferMs));
                for (int i = 0; i < copy.Count && i < count; i++)
                {
                    HandoffRecord r = copy[i];
                    lines.Add(r.Path + " bytes=" + r.Bytes + " forward_queue_ms=" + r.ForwardQueueMs + " forward_ms=" + r.ForwardMs
                              + " body_queue_ms=" + r.BodyQueueMs + " buffer_ms=" + Math.Round(r.BufferMs)
                              + " handed_at_ms=" + Math.Round(r.HandedMs)
                              + " first_read_wait_ms=" + (r.FirstReadWaitMs.HasValue ? Math.Round(r.FirstReadWaitMs.Value).ToString() : "never")
                              + " read_end_ms=" + (r.ReadEndMs.HasValue ? Math.Round(r.ReadEndMs.Value).ToString() : "never"));
                }
            }
            return lines;
        }

        /// <summary>Every handoff in the order it was handed to WebView2: the full per-request timeline of a start.</summary>
        internal List<string> HandoffTimeline()
        {
            var lines = new List<string>();
            lock (Handoffs)
            {
                var copy = new List<HandoffRecord>(Handoffs);
                copy.Sort((a, b) => a.HandedMs.CompareTo(b.HandedMs));
                foreach (HandoffRecord r in copy)
                {
                    lines.Add(r.Path + " bytes=" + r.Bytes + " handed_at_ms=" + Math.Round(r.HandedMs)
                              + " forward_queue_ms=" + r.ForwardQueueMs + " forward_ms=" + r.ForwardMs
                              + " body_queue_ms=" + r.BodyQueueMs + " buffer_ms=" + Math.Round(r.BufferMs)
                              + " first_read_wait_ms=" + (r.FirstReadWaitMs.HasValue ? Math.Round(r.FirstReadWaitMs.Value).ToString() : "never")
                              + " read_end_ms=" + (r.ReadEndMs.HasValue ? Math.Round(r.ReadEndMs.Value).ToString() : "never"));
                }
            }
            return lines;
        }

        // ---------------------------------------------------------------- ordinary requests

        /// <summary>Every request for the virtual host goes to the engine. Responses stream from the pipe.</summary>
        internal async void ForwardRequest(CoreWebView2WebResourceRequestedEventArgs e, CoreWebView2Environment env)
        {
            CoreWebView2Deferral deferral = e.GetDeferral();
            try
            {
                CoreWebView2WebResourceRequest request = e.Request;
                string method = request.Method;
                var uri = new Uri(request.Uri);
                var headers = new List<KeyValuePair<string, string>>();
                foreach (KeyValuePair<string, string> header in request.Headers) headers.Add(header);
                byte[] body = null;
                if (request.Content != null)
                {
                    using (var buffer = new MemoryStream())
                    {
                        request.Content.CopyTo(buffer);
                        body = buffer.ToArray();
                    }
                }
                var clock = Stopwatch.StartNew();
                // Three phases, each timed from the request's entry: waiting for a worker and the forward (up to the head),
                // then waiting for a worker to read the body. A long wait with a short forward is the shell's own queue.
                long forwardStart = 0;
                PipeResponse answer = await Blocking(() =>
                {
                    forwardStart = clock.ElapsedMilliseconds;
                    return bridge.Forward(method, uri.PathAndQuery, headers, body, null);
                });
                long headAt = clock.ElapsedMilliseconds;
                Responses.Add(new KeyValuePair<string, int>(uri.AbsolutePath, answer.Status));
                ResponseMs.Add(new KeyValuePair<string, long>(uri.AbsolutePath + " (connect " + answer.ConnectMs + " ms)", headAt));
                // The whole body is read off the pipe now, so the engine's pipe instance is free at once. WebView2 then reads
                // the buffered copy; how long it takes to start reading is recorded per response.
                Stream responseBody = await Blocking(() =>
                {
                    long bodyStart = clock.ElapsedMilliseconds;
                    var timing = new RequestTiming { ForwardQueueMs = forwardStart, ForwardMs = headAt - forwardStart, BodyQueueMs = bodyStart - headAt };
                    return ReadWholeBody(answer, uri.AbsolutePath, timing);
                });
                e.Response = env.CreateWebResourceResponse(responseBody, answer.Status, answer.Reason, answer.HeaderText);
            }
            catch (Exception ex)
            {
                byte[] error = Encoding.UTF8.GetBytes("{\"error\":\"engine-unavailable\",\"detail\":\"" + Clean(ex.GetBaseException().Message) + "\"}");
                e.Response = env.CreateWebResourceResponse(new MemoryStream(error), 502, "Bridge Error",
                    "Content-Type: application/json; charset=utf-8\r\nCache-Control: no-store\r\n");
            }
            finally
            {
                deferral.Complete();
            }
        }

        // ---------------------------------------------------------------- page messages

        /// <summary>Accepts only object messages from the virtual origin; everything else is rejected.</summary>
        internal void HandleMessage(CoreWebView2 core, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string id = null;
            try
            {
                Uri source;
                if (!Uri.TryCreate(e.Source, UriKind.Absolute, out source) || source.Scheme != "https"
                    || source.Host != PipeBridge.VirtualHost || source.Port != 443)
                    throw new ContractViolation("origin");
                var message = json.DeserializeObject(e.WebMessageAsJson) as Dictionary<string, object>;
                if (message == null) throw new ContractViolation("format");
                id = OptionalId(message);
                string op = message.ContainsKey("op") ? message["op"] as string : null;
                MessageLog.Add("accepted op=" + op + " id=" + id);
                if (op == "stream") StartStream(core, message, id);
                else if (op == "abort") Abort(core, message, id);
                else if (op == "save") StartSave(core, message, id);
                else throw new ContractViolation("unknown-op");
            }
            catch (ContractViolation violation)
            {
                MessageLog.Add("rejected reason=" + violation.Reason + " id=" + id);
                Post(core, Rejected(violation.Reason, id));
            }
            catch (Exception ex)
            {
                MessageLog.Add("error " + Clean(ex.GetBaseException().Message) + " id=" + id);
            }
        }

        private void StartStream(CoreWebView2 core, Dictionary<string, object> message, string id)
        {
            CheckKeys(message, "op", "id", "method", "path", "headers", "body", "bodyEncoding");
            if (id == null) throw new ContractViolation("bad-id");
            string method = message.ContainsKey("method") ? message["method"] as string : null;
            if (method != "GET" && method != "POST") throw new ContractViolation("format");
            string path = ValidPath(message.ContainsKey("path") ? message["path"] : null);
            var headers = ParseHeaders(message.ContainsKey("headers") ? message["headers"] : null);
            byte[] body = ParseBody(message, method);
            if (streams.ContainsKey(id)) throw new ContractViolation("bad-id");
            if (streams.Count >= MaxStreams) throw new ContractViolation("too-many-streams");
            var job = new StreamJob();
            job.Id = id;
            job.Core = core;
            streams[id] = job;
            RunStream(job, method, path, headers, body);
        }

        private void Abort(CoreWebView2 core, Dictionary<string, object> message, string id)
        {
            CheckKeys(message, "op", "id");
            if (id == null) throw new ContractViolation("bad-id");
            StreamJob job;
            if (!streams.TryGetValue(id, out job)) return; // unknown ids are ignored
            job.Aborted = true;
            streams.Remove(id);
            if (job.Response != null) job.Response.Body.Dispose(); // closes the pipe connection; the engine stops writing
            Post(core, Message("error", id, "data", "aborted"));
        }

        private void StartSave(CoreWebView2 core, Dictionary<string, object> message, string id)
        {
            CheckKeys(message, "op", "id", "path", "suggestedName", "reveal");
            string path = ValidPath(message.ContainsKey("path") ? message["path"] : null);
            string suggested = message.ContainsKey("suggestedName") ? message["suggestedName"] as string : null;
            if (suggested == null || suggested.Length < 1 || suggested.Length > MaxSuggestedName
                || suggested == "." || suggested == ".." || suggested.IndexOfAny(BadNameChars) >= 0 || HasControl(suggested))
                throw new ContractViolation("bad-name");
            bool reveal = false;
            if (message.ContainsKey("reveal"))
            {
                if (!(message["reveal"] is bool)) throw new ContractViolation("format");
                reveal = (bool)message["reveal"];
            }
            if (saveBusy) throw new ContractViolation("busy");
            saveBusy = true;
            // A modal WinForms dialog needs its own message loop. Return from the WebView2 callback first.
            owner.BeginInvoke(new Action(delegate {
                try { ChooseSaveTarget(core, id, path, suggested, reveal); }
                catch (Exception ex) {
                    saveBusy = false;
                    Post(core, SaveResult(id, "error", null, 0, ErrorCode(ex)));
                }
            }));
        }

        private void ChooseSaveTarget(CoreWebView2 core, string id, string path, string suggested, bool reveal)
        {
            string target = null;
            using (var dialog = new SaveFileDialog())
            {
                dialog.FileName = suggested;
                if (SaveInitialFolder != null) dialog.InitialDirectory = SaveInitialFolder;
                dialog.OverwritePrompt = true;
                dialog.Title = Program.Say("保存文件", "Save file");
                MessageLog.Add("windows before save dialog: " + SaveDialogDriver.DescribeTopLevel());
                DialogResult answer = dialog.ShowDialog(owner);
                MessageLog.Add("save dialog returned " + answer + "; windows after: " + SaveDialogDriver.DescribeTopLevel());
                if (answer == DialogResult.OK) target = dialog.FileName;
            }
            if (target == null)
            {
                saveBusy = false;
                Post(core, SaveResult(id, "cancelled", null, 0, null));
                return;
            }
            RunSave(core, id, path, target, reveal);
        }

        // ---------------------------------------------------------------- running streams and saves

        private async void RunStream(StreamJob job, string method, string path, List<KeyValuePair<string, string>> headers, byte[] body)
        {
            try
            {
                Action<long, long> progress = delegate(long sent, long total)
                {
                    owner.BeginInvoke(new Action(delegate
                    {
                        if (!job.Aborted && !job.Done)
                        {
                            var row = Message("progress", job.Id);
                            row["sent"] = sent;
                            row["total"] = total;
                            Post(job.Core, row);
                        }
                    }));
                };
                PipeResponse answer = await Blocking(() => bridge.Forward(method, path, headers, body, body == null ? null : progress));
                job.Response = answer;
                if (job.Aborted)
                {
                    answer.Body.Dispose();
                    return;
                }
                bool text = IsText(answer.ContentType);
                var head = Message("head", job.Id);
                head["status"] = answer.Status;
                head["contentType"] = answer.ContentType;
                head["encoding"] = text ? "utf8" : "base64";
                Post(job.Core, head);
                System.Text.Decoder decoder = text ? Encoding.UTF8.GetDecoder() : null;
                var buffer = new byte[Piece];
                while (true)
                {
                    int n = await Blocking(() => answer.Body.Read(buffer, 0, buffer.Length));
                    if (job.Aborted) return;
                    if (n <= 0) break;
                    string data;
                    if (decoder != null)
                    {
                        char[] chars = new char[decoder.GetCharCount(buffer, 0, n)];
                        int written = decoder.GetChars(buffer, 0, n, chars, 0);
                        data = new string(chars, 0, written);
                    }
                    else data = Convert.ToBase64String(buffer, 0, n);
                    if (data.Length > 0) Post(job.Core, Message("chunk", job.Id, "data", data));
                }
                if (job.Aborted) return;
                job.Done = true;
                Post(job.Core, Message("end", job.Id));
            }
            catch (Exception ex)
            {
                if (!job.Aborted)
                {
                    job.Done = true;
                    Post(job.Core, Message("error", job.Id, "data", ErrorCode(ex)));
                }
            }
            finally
            {
                StreamJob current;
                if (streams.TryGetValue(job.Id, out current) && current == job) streams.Remove(job.Id);
                if (job.Response != null) job.Response.Body.Dispose();
            }
        }

        private async void RunSave(CoreWebView2 core, string id, string path, string target, bool reveal)
        {
            try
            {
                long bytes = await Blocking<long>(delegate
                {
                    PipeResponse answer = bridge.Forward("GET", path, new List<KeyValuePair<string, string>>(), null, null);
                    try
                    {
                        if (answer.Status != 200) throw new IOException("The engine answered " + answer.Status + ".");
                        using (var file = new FileStream(target, FileMode.Create, FileAccess.Write, FileShare.None))
                        {
                            var buffer = new byte[Piece];
                            long total = 0;
                            while (true)
                            {
                                int n = answer.Body.Read(buffer, 0, buffer.Length);
                                if (n <= 0) break;
                                file.Write(buffer, 0, n);
                                total += n;
                            }
                            return total;
                        }
                    }
                    finally
                    {
                        answer.Body.Dispose();
                    }
                });
                if (reveal)
                {
                    try { Process.Start("explorer.exe", "/select,\"" + target + "\""); }
                    catch (Exception) { }
                }
                Post(core, SaveResult(id, "saved", target, bytes, null));
                var finished = SaveFinished;
                if (finished != null) finished("saved", target, bytes);
            }
            catch (Exception ex)
            {
                try { if (File.Exists(target)) File.Delete(target); } catch (Exception) { }
                Post(core, SaveResult(id, "error", target, 0, ErrorCode(ex)));
                var finished = SaveFinished;
                if (finished != null) finished("error", target, 0);
            }
            finally
            {
                saveBusy = false;
            }
        }

        // ---------------------------------------------------------------- validation

        private static void CheckKeys(Dictionary<string, object> message, params string[] allowed)
        {
            foreach (string key in message.Keys)
            {
                if (Array.IndexOf(allowed, key) < 0) throw new ContractViolation("unknown-key:" + Clean(key));
            }
        }

        private static string OptionalId(Dictionary<string, object> message)
        {
            if (!message.ContainsKey("id")) return null;
            string id = message["id"] as string;
            if (id == null || !IdPattern.IsMatch(id)) throw new ContractViolation("bad-id");
            return id;
        }

        private static string ValidPath(object value)
        {
            string path = value as string;
            if (path == null || path.Length < 1 || path.Length > MaxPath || path[0] != '/' || path.StartsWith("//", StringComparison.Ordinal)
                || path.IndexOf('\\') >= 0 || HasControl(path))
                throw new ContractViolation("bad-path");
            return path;
        }

        private static List<KeyValuePair<string, string>> ParseHeaders(object value)
        {
            var result = new List<KeyValuePair<string, string>>();
            if (value == null) return result;
            var map = value as Dictionary<string, object>;
            if (map == null) throw new ContractViolation("bad-header");
            if (map.Count > MaxHeaders) throw new ContractViolation("bad-header");
            foreach (KeyValuePair<string, object> pair in map)
            {
                if (!HeaderNamePattern.IsMatch(pair.Key)) throw new ContractViolation("bad-header");
                if (Array.IndexOf(ForbiddenHeaders, pair.Key.ToLowerInvariant()) >= 0)
                    throw new ContractViolation("forbidden-header:" + Clean(pair.Key));
                string text = pair.Value as string;
                if (text == null || text.Length > MaxHeaderValue || text.IndexOf('\r') >= 0 || text.IndexOf('\n') >= 0 || text.IndexOf('\0') >= 0)
                    throw new ContractViolation("bad-header");
                result.Add(new KeyValuePair<string, string>(pair.Key, text));
            }
            return result;
        }

        private static byte[] ParseBody(Dictionary<string, object> message, string method)
        {
            if (!message.ContainsKey("body")) return null;
            if (method != "POST") throw new ContractViolation("bad-body");
            string text = message["body"] as string;
            if (text == null) throw new ContractViolation("bad-body");
            string encoding = message.ContainsKey("bodyEncoding") ? message["bodyEncoding"] as string : "utf8";
            byte[] bytes;
            if (encoding == "utf8") bytes = Encoding.UTF8.GetBytes(text);
            else if (encoding == "base64")
            {
                try { bytes = Convert.FromBase64String(text); }
                catch (FormatException) { throw new ContractViolation("bad-body"); }
            }
            else throw new ContractViolation("bad-body");
            if (bytes.Length > MaxBodyBytes) throw new ContractViolation("bad-body");
            return bytes;
        }

        private static bool HasControl(string text)
        {
            foreach (char c in text) if (c < 0x20 || c == 0x7f) return true;
            return false;
        }

        private static bool IsText(string contentType)
        {
            string type = (contentType ?? "").Split(';')[0].Trim().ToLowerInvariant();
            return type.StartsWith("text/", StringComparison.Ordinal) || type == "application/json" || type == "application/x-ndjson"
                || type == "application/javascript" || type == "application/xml" || type == "image/svg+xml";
        }

        private static string ErrorCode(Exception ex)
        {
            if (ex is TimeoutException) return "timeout";
            Exception root = ex.GetBaseException();
            if (root is TimeoutException) return "timeout";
            return "bridge-error:" + Clean(root.Message);
        }

        private static string Clean(string text)
        {
            if (text == null) return "";
            string single = text.Replace("\r", " ").Replace("\n", " ").Replace("\"", "'");
            return single.Length > 120 ? single.Substring(0, 120) : single;
        }

        // ---------------------------------------------------------------- messages out

        private static Dictionary<string, object> Message(string type, string id)
        {
            var row = new Dictionary<string, object>();
            row["type"] = type;
            if (id != null) row["id"] = id;
            return row;
        }

        private static Dictionary<string, object> Message(string type, string id, string key, object value)
        {
            var row = Message(type, id);
            row[key] = value;
            return row;
        }

        private static Dictionary<string, object> Rejected(string reason, string id)
        {
            var row = Message("rejected", id);
            row["reason"] = reason;
            return row;
        }

        private static Dictionary<string, object> SaveResult(string id, string status, string path, long bytes, string detail)
        {
            var row = Message("save-result", id);
            row["status"] = status;
            if (path != null) row["path"] = path;
            if (status == "saved") row["bytes"] = bytes;
            if (detail != null) row["data"] = detail;
            return row;
        }

        // Always on the UI thread (the WebView2 object lives there).
        private void Post(CoreWebView2 core, Dictionary<string, object> message)
        {
            try { core.PostWebMessageAsJson(json.Serialize(message)); }
            catch (Exception) { }
        }
    }
}
