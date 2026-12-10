// WP-40 bridge probe (spike, not product code).
// Hosts WebView2 on a virtual host, forwards /api/* and /__probe/* requests to
// desktop_bridge.py over a named pipe, runs the probe checks in the page
// (probe.js) and writes bridge_probe_report.json. Then it exits by itself.
// C# 5 only: built with csc /langversion:5 (see build_probe.ps1).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.IO.Pipes;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Oryvia.BridgeProbe
{
    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            // Options are "--name value"; a bare "--name" is a switch whose value is "1".
            var options = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < args.Length; i++)
            {
                string key = args[i].StartsWith("--", StringComparison.Ordinal) ? args[i].Substring(2) : args[i];
                string value = "1";
                if (i + 1 < args.Length && !args[i + 1].StartsWith("--", StringComparison.Ordinal))
                {
                    value = args[i + 1];
                    i++;
                }
                options[key] = value;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var form = new ProbeForm(options);
            Application.Run(form);
            return form.ExitCode;
        }
    }

    internal sealed class BridgeResponse
    {
        public int Status;
        public string Reason;
        public string Headers;
        public Stream Body;
    }

    // Forwards one HTTP/1.1 request to the pipe and returns the response with its body still on the pipe.
    internal static class BridgeClient
    {
        // The per-launch token, set by the host before any request; the bridge refuses requests without it.
        public static string Token;

        private static readonly Encoding Latin1 = Encoding.GetEncoding(28591);
        private static readonly string[] RequestSkip = { "host", "connection", "content-length", "accept-encoding", "transfer-encoding", "keep-alive", "proxy-connection" };
        private static readonly string[] ResponseSkip = { "connection", "transfer-encoding", "keep-alive" };
        private const string VirtualHost = "workstation.oryvia.example";

        private sealed class ResponseHead
        {
            public int Status;
            public string Reason = "";
            public string HeaderText = "";
            public long ContentLength = -1;
        }

        public static BridgeResponse Forward(string pipeName, string method, string target,
            List<KeyValuePair<string, string>> headers, byte[] body)
        {
            var pipe = new NamedPipeClientStream(".", pipeName, PipeDirection.InOut, PipeOptions.None,
                TokenImpersonationLevel.Identification);
            bool handedOff = false;
            try
            {
                pipe.Connect(10000);
                WriteRequest(pipe, method, target, headers, body);
                ResponseHead head = ReadHead(pipe);
                var response = new BridgeResponse();
                response.Status = head.Status;
                response.Reason = head.Reason;
                response.Headers = head.HeaderText;
                response.Body = new PipeBodyStream(pipe, head.ContentLength);
                handedOff = true;
                return response;
            }
            finally
            {
                if (!handedOff) pipe.Dispose();
            }
        }

        private static void WriteRequest(Stream pipe, string method, string target,
            List<KeyValuePair<string, string>> headers, byte[] body)
        {
            var text = new StringBuilder();
            text.Append(method).Append(' ').Append(target).Append(" HTTP/1.1\r\n");
            text.Append("Host: ").Append(VirtualHost).Append("\r\n");
            foreach (KeyValuePair<string, string> header in headers)
            {
                if (Array.IndexOf(RequestSkip, header.Key.ToLowerInvariant()) >= 0) continue;
                text.Append(header.Key).Append(": ").Append(header.Value).Append("\r\n");
            }
            if (body != null) text.Append("Content-Length: ").Append(body.Length.ToString(CultureInfo.InvariantCulture)).Append("\r\n");
            if (Token != null) text.Append("X-Oryvia-Bridge-Token: ").Append(Token).Append("\r\n");
            text.Append("Connection: close\r\n\r\n");
            byte[] head = Latin1.GetBytes(text.ToString());
            pipe.Write(head, 0, head.Length);
            if (body != null && body.Length > 0) pipe.Write(body, 0, body.Length);
            pipe.Flush();
        }

        // Reads the status line and headers one byte at a time, so no body byte is consumed.
        private static ResponseHead ReadHead(Stream pipe)
        {
            var raw = new MemoryStream();
            while (true)
            {
                int b = pipe.ReadByte();
                if (b < 0) throw new IOException("The bridge closed the pipe before the response head.");
                raw.WriteByte((byte)b);
                int n = (int)raw.Length;
                if (n >= 4)
                {
                    byte[] a = raw.GetBuffer();
                    if (a[n - 4] == 13 && a[n - 3] == 10 && a[n - 2] == 13 && a[n - 1] == 10) break;
                }
                if (n > 65536) throw new IOException("The response head is larger than 64 KiB.");
            }
            string[] lines = Latin1.GetString(raw.ToArray()).Split(new string[] { "\r\n" }, StringSplitOptions.None);
            string[] status = lines[0].Split(new char[] { ' ' }, 3);
            var head = new ResponseHead();
            head.Status = int.Parse(status[1], CultureInfo.InvariantCulture);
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
                if (lower == "content-length") head.ContentLength = long.Parse(value, CultureInfo.InvariantCulture);
                if (Array.IndexOf(ResponseSkip, lower) < 0) text.Append(name).Append(": ").Append(value).Append("\r\n");
            }
            head.HeaderText = text.ToString();
            return head;
        }
    }

    // Body of a response: the rest of the pipe, or exactly Content-Length bytes when the head declares them.
    internal sealed class PipeBodyStream : Stream
    {
        private readonly NamedPipeClientStream pipe;
        private long remaining;

        public PipeBodyStream(NamedPipeClientStream pipe, long contentLength)
        {
            this.pipe = pipe;
            remaining = contentLength;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            if (remaining == 0) return 0;
            int want = count;
            if (remaining > 0 && want > remaining) want = (int)remaining;
            int read = pipe.Read(buffer, offset, want);
            if (read <= 0)
            {
                remaining = 0;
                return 0;
            }
            if (remaining > 0) remaining -= read;
            return read;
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
            if (disposing) pipe.Dispose();
            base.Dispose(disposing);
        }
    }

    internal sealed class ProbeForm : Form
    {
        private const string VirtualHost = "workstation.oryvia.example";
        private const string Origin = "https://workstation.oryvia.example";
        private const string StreamPath = "/__probe/stream";

        private readonly Dictionary<string, string> options;
        private readonly string pipeName;
        private readonly Stopwatch clock = Stopwatch.StartNew();
        private readonly object sync = new object();
        private readonly List<string> log = new List<string>();
        private readonly List<string> bridgeLines = new List<string>();
        private readonly List<object> pipeRequests = new List<object>();
        private readonly List<object> httpErrors = new List<object>();
        private readonly List<string> filters = new List<string>();
        private readonly Dictionary<string, Dictionary<string, object>> routes = new Dictionary<string, Dictionary<string, object>>();
        private readonly ManualResetEvent bridgeReady = new ManualResetEvent(false);
        private readonly JavaScriptSerializer json = new JavaScriptSerializer();
        private readonly System.Windows.Forms.Timer watchdog = new System.Windows.Forms.Timer();
        private CoreWebView2Environment environment;
        private WebView2 view;
        private Process bridge;
        private string bridgeReadyLine = "";
        private bool navigated, triedIndex, finished;
        private Dictionary<string, object> pageResults;
        public int ExitCode = 1;

        internal ProbeForm(Dictionary<string, string> options)
        {
            this.options = options;
            string requested;
            pipeName = options.TryGetValue("pipe-name", out requested) ? requested : "oryvia-wp40-" + Guid.NewGuid().ToString("N");
            Text = "ORYVIA WP-40 bridge probe";
            Width = 1100;
            Height = 760;
            StartPosition = FormStartPosition.CenterScreen;
            watchdog.Interval = 900000;
            watchdog.Tick += delegate { Finish("timeout"); };
        }

        private string Required(string key)
        {
            string value;
            if (!options.TryGetValue(key, out value)) throw new ArgumentException("missing --" + key);
            return value;
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            watchdog.Start();
            StartProbe();
        }

        private async void StartProbe()
        {
            try
            {
                await StartBridgeAsync();
                await StartWebViewAsync();
            }
            catch (Exception ex)
            {
                Log("error: " + ex.GetBaseException().Message);
                Finish("error");
            }
        }

        private async Task StartBridgeAsync()
        {
            var info = new ProcessStartInfo(Required("python"),
                "-I -X utf8 isolated_entry.py desktop_bridge.py --pipe-name " + pipeName + " --probe --token-stdin");
            info.WorkingDirectory = Required("root");
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            info.RedirectStandardInput = true;
            info.RedirectStandardOutput = true;
            info.RedirectStandardError = true;
            info.StandardOutputEncoding = Encoding.UTF8;
            info.StandardErrorEncoding = Encoding.UTF8;
            bridge = new Process();
            bridge.StartInfo = info;
            bridge.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e)
            {
                if (e.Data == null) return;
                if (e.Data.StartsWith("BRIDGE_READY", StringComparison.Ordinal))
                {
                    bridgeReadyLine = e.Data;
                    bridgeReady.Set();
                }
                else AddBridgeLine("out: " + e.Data);
            };
            bridge.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e)
            {
                if (e.Data != null) AddBridgeLine("err: " + e.Data);
            };
            bridge.Start();
            // Per-launch token, on stdin only (never on the command line). Stdin stays open: its end stops the bridge.
            BridgeClient.Token = Guid.NewGuid().ToString("N") + Guid.NewGuid().ToString("N");
            // Raw UTF-8 bytes without a byte-order mark: the bridge compares the line as text.
            byte[] tokenLine = new UTF8Encoding(false).GetBytes(BridgeClient.Token + "\n");
            bridge.StandardInput.BaseStream.Write(tokenLine, 0, tokenLine.Length);
            bridge.StandardInput.BaseStream.Flush();
            bridge.BeginOutputReadLine();
            bridge.BeginErrorReadLine();
            bool ready = await Task.Run(() => bridgeReady.WaitOne(90000));
            if (!ready) throw new InvalidOperationException("The bridge did not report BRIDGE_READY.");
            Log("bridge: " + bridgeReadyLine);
        }

        private async Task StartWebViewAsync()
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(AppDomain.CurrentDomain.BaseDirectory);
            environment = await CoreWebView2Environment.CreateAsync(null, Required("profile"), null);
            view = new WebView2();
            view.Dock = DockStyle.Fill;
            Controls.Add(view);
            await view.EnsureCoreWebView2Async(environment);
            CoreWebView2 core = view.CoreWebView2;
            core.Settings.IsWebMessageEnabled = true;
            core.Settings.AreDevToolsEnabled = false;
            if (options.ContainsKey("mapping"))
            {
                // The design as written: folder mapping for static files, filters for the API paths.
                // Measured: WebResourceRequested is not raised for a host that has a folder mapping.
                core.SetVirtualHostNameToFolderMapping(VirtualHost, Required("static"), CoreWebView2HostResourceAccessKind.Allow);
                AddFilter(core, Origin + "/api/*");
                AddFilter(core, Origin + "/__probe/*");
            }
            else
            {
                // Prototype used for the results: no folder mapping; one filter on the host.
                // Static files are read from the static folder here; /api and /__probe go to the pipe.
                AddFilter(core, Origin + "/*");
            }
            core.WebResourceRequested += OnWebResourceRequested;
            core.WebResourceResponseReceived += OnResponseReceived;
            core.WebMessageReceived += OnWebMessage;
            core.NavigationCompleted += OnNavigationCompleted;
            core.ProcessFailed += delegate(object sender, CoreWebView2ProcessFailedEventArgs e)
            {
                Log("webview process failed: " + e.ProcessFailedKind);
            };
            string script = File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "probe.js"));
            await core.AddScriptToExecuteOnDocumentCreatedAsync(script);
            Log("navigate " + Origin + "/");
            core.Navigate(Origin + "/");
        }

        private void AddFilter(CoreWebView2 core, string uri)
        {
            core.AddWebResourceRequestedFilter(uri, CoreWebView2WebResourceContext.All);
            filters.Add(uri);
        }

        private void OnNavigationCompleted(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            Log("navigation completed: success=" + e.IsSuccess + " error=" + e.WebErrorStatus + " url=" + view.CoreWebView2.Source);
            if (!e.IsSuccess)
            {
                if (!triedIndex)
                {
                    triedIndex = true;
                    view.CoreWebView2.Navigate(Origin + "/index.html");
                    return;
                }
                Finish("navigation_failed");
                return;
            }
            if (navigated) return;
            navigated = true;
            view.CoreWebView2.ExecuteScriptAsync("window.__wp40 && window.__wp40.start();");
        }

        private async void OnWebResourceRequested(object sender, CoreWebView2WebResourceRequestedEventArgs e)
        {
            CoreWebView2Deferral deferral = e.GetDeferral();
            string method = "GET";
            string target = "/";
            try
            {
                CoreWebView2WebResourceRequest request = e.Request;
                method = request.Method;
                var uri = new Uri(request.Uri);
                target = uri.PathAndQuery;
                if (!IsBridged(uri.AbsolutePath))
                {
                    ServeFromDisk(e, uri.AbsolutePath);
                    return;
                }
                AddRoute(uri.AbsolutePath, "pipe");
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
                long started = clock.ElapsedMilliseconds;
                BridgeResponse answer = await Task.Run(() => BridgeClient.Forward(pipeName, method, target, headers, body));
                e.Response = environment.CreateWebResourceResponse(answer.Body, answer.Status, answer.Reason, answer.Headers);
                AddPipeRequest(method, target, answer.Status, clock.ElapsedMilliseconds - started);
            }
            catch (Exception ex)
            {
                Log("bridge error on " + method + " " + target + ": " + ex.GetBaseException().Message);
                e.Response = environment.CreateWebResourceResponse(null, 502, "Bridge Error",
                    "Content-Type: text/plain; charset=utf-8\r\n");
            }
            finally
            {
                deferral.Complete();
            }
        }

        private void OnResponseReceived(object sender, CoreWebView2WebResourceResponseReceivedEventArgs e)
        {
            if (e.Response.StatusCode < 400) return;
            var row = new Dictionary<string, object>();
            row["uri"] = e.Request.Uri;
            row["status"] = e.Response.StatusCode;
            httpErrors.Add(row);
        }

        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string text = e.TryGetWebMessageAsString();
            if (text == null) return;
            var message = json.DeserializeObject(text) as Dictionary<string, object>;
            if (message == null) return;
            object typeValue;
            string type = message.TryGetValue("type", out typeValue) ? typeValue as string : null;
            if (type == "push-request")
            {
                PushStream();
            }
            else if (type == "progress")
            {
                Log("page check " + message["name"] + " pass=" + message["pass"]);
            }
            else if (type == "probe-done")
            {
                pageResults = message;
                Finish("done");
            }
        }

        // Fallback path: the host reads the pipe response and pushes each line to the page as a web message.
        private async void PushStream()
        {
            CoreWebView2 core = view.CoreWebView2;
            try
            {
                BridgeResponse answer = await Task.Run(() => BridgeClient.Forward(pipeName, "GET", StreamPath,
                    new List<KeyValuePair<string, string>>(), null));
                using (var reader = new StreamReader(answer.Body, Encoding.UTF8))
                {
                    while (true)
                    {
                        string line = await Task.Run(() => reader.ReadLine());
                        if (line == null) break;
                        if (line.Length > 0) core.PostWebMessageAsString(line);
                    }
                }
                core.PostWebMessageAsString("{\"end\":true}");
                Log("push stream finished");
            }
            catch (Exception ex)
            {
                Log("push stream error: " + ex.GetBaseException().Message);
                core.PostWebMessageAsString("{\"end\":true,\"error\":true}");
            }
        }

        private static bool IsBridged(string absolutePath)
        {
            return absolutePath.StartsWith("/api/", StringComparison.Ordinal) || absolutePath.StartsWith("/__probe/", StringComparison.Ordinal);
        }

        // Static files for the virtual host, read from the static folder. Paths are confined to that folder.
        private void ServeFromDisk(CoreWebView2WebResourceRequestedEventArgs e, string absolutePath)
        {
            string relative = Uri.UnescapeDataString(absolutePath).TrimStart('/');
            if (relative.Length == 0) relative = "index.html";
            string root = Path.GetFullPath(Required("static")).TrimEnd('\\') + "\\";
            string full = Path.GetFullPath(root + relative.Replace('/', '\\'));
            if (!full.StartsWith(root, StringComparison.OrdinalIgnoreCase) || !File.Exists(full))
            {
                AddRoute(absolutePath, "disk-404");
                e.Response = environment.CreateWebResourceResponse(null, 404, "Not Found", "Content-Type: text/plain; charset=utf-8\r\n");
                return;
            }
            AddRoute(absolutePath, "disk");
            FileStream stream = File.OpenRead(full);
            e.Response = environment.CreateWebResourceResponse(stream, 200, "OK",
                "Content-Type: " + ContentTypeFor(full) + "\r\nContent-Length: " + stream.Length.ToString(CultureInfo.InvariantCulture)
                + "\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\n");
        }

        private static string ContentTypeFor(string path)
        {
            switch (Path.GetExtension(path).ToLowerInvariant())
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js": return "text/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".txt": case ".md": case ".csv": return "text/plain; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".jpg": case ".jpeg": return "image/jpeg";
                case ".webp": return "image/webp";
                case ".gif": return "image/gif";
                case ".woff2": return "font/woff2";
                case ".woff": return "font/woff";
                case ".ttf": return "font/ttf";
                case ".otf": return "font/otf";
                case ".pdf": return "application/pdf";
                case ".mp4": return "video/mp4";
                case ".webm": return "video/webm";
                default: return "application/octet-stream";
            }
        }

        private void AddRoute(string path, string handler)
        {
            lock (sync)
            {
                string key = handler + " " + path;
                Dictionary<string, object> row;
                if (!routes.TryGetValue(key, out row))
                {
                    row = new Dictionary<string, object>();
                    row["path"] = path;
                    row["handler"] = handler;
                    row["count"] = 0;
                    routes[key] = row;
                }
                row["count"] = (int)row["count"] + 1;
            }
        }

        private void AddPipeRequest(string method, string target, int status, long elapsedMs)
        {
            var row = new Dictionary<string, object>();
            row["method"] = method;
            row["target"] = target;
            row["status"] = status;
            row["head_ms"] = elapsedMs;
            pipeRequests.Add(row);
        }

        private void Log(string text)
        {
            lock (sync) { log.Add(clock.ElapsedMilliseconds.ToString(CultureInfo.InvariantCulture) + " ms " + text); }
        }

        private void AddBridgeLine(string text)
        {
            lock (sync) { bridgeLines.Add(text); }
        }

        private void Finish(string status)
        {
            if (finished) return;
            finished = true;
            ExitCode = status == "done" ? 0 : 1;
            try { WriteReport(status); }
            catch (Exception ex) { Console.Error.WriteLine("report failed: " + ex.Message); }
            try
            {
                if (bridge != null && !bridge.HasExited)
                {
                    bridge.StandardInput.Close();
                    if (!bridge.WaitForExit(5000)) bridge.Kill();
                }
            }
            catch (Exception) { }
            BeginInvoke(new MethodInvoker(Close));
        }

        private void WriteReport(string status)
        {
            var host = new Dictionary<string, object>();
            host["pid"] = Process.GetCurrentProcess().Id;
            host["bridge_pid"] = SafeBridgePid();
            host["webview2_runtime"] = SafeRuntimeVersion();
            host["webview2_browser_pid"] = SafeBrowserPid();
            host["pipe_path"] = @"\\.\pipe\" + pipeName;
            host["bridge_ready_line"] = bridgeReadyLine;
            host["virtual_host"] = VirtualHost;
            host["static_folder"] = Required("static");
            host["webview_filters"] = filters;

            var report = new Dictionary<string, object>();
            report["schema"] = "ORYVIA_WP40_BRIDGE_PROBE_V1";
            report["status"] = status;
            report["finished_local"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
            report["elapsed_ms"] = clock.ElapsedMilliseconds;
            report["host"] = host;
            report["mapping_mode"] = options.ContainsKey("mapping");
            report["page"] = pageResults;
            lock (sync)
            {
                var rows = new List<object>();
                foreach (Dictionary<string, object> row in routes.Values) rows.Add(row);
                report["requests_by_path"] = rows;
                report["pipe_requests"] = pipeRequests;
                report["http_errors_400_plus"] = httpErrors;
                report["host_log"] = log;
                report["bridge_output"] = bridgeLines.Count > 80 ? bridgeLines.GetRange(bridgeLines.Count - 80, 80) : bridgeLines;
            }
            var serializer = new JavaScriptSerializer();
            serializer.MaxJsonLength = int.MaxValue;
            File.WriteAllText(Required("out"), serializer.Serialize(report), new UTF8Encoding(false));
        }

        private int SafeBridgePid()
        {
            try { return bridge != null ? bridge.Id : 0; }
            catch (InvalidOperationException) { return 0; }
        }

        private static string SafeRuntimeVersion()
        {
            try { return CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch (Exception ex) { return "unavailable: " + ex.Message; }
        }

        private long SafeBrowserPid()
        {
            try { return view != null && view.CoreWebView2 != null ? (long)view.CoreWebView2.BrowserProcessId : 0; }
            catch (Exception) { return 0; }
        }
    }
}
