// SelfTest.cs - acceptance checks for the piped shell (WP-45a). Run: ORYVIA.Workstation.exe --self-test <folder>
// The full run opens the window ten times (pipe x5, http x5), runs the page checks once on the first
// pipe run, and writes selftest_report.json and selftest_report.md into <folder>. C# 5 only.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Oryvia.Desktop
{
    internal sealed class SelfTestContext : ApplicationContext
    {
        private readonly string outputFolder;
        private readonly System.Windows.Forms.Timer starter = new System.Windows.Forms.Timer();
        private readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        private readonly List<object> runs = new List<object>();
        private string script;

        internal SelfTestContext(string outputFolder)
        {
            this.outputFolder = Path.GetFullPath(outputFolder);
            Directory.CreateDirectory(this.outputFolder);
            // Tests never write under LocalAppData: a temporary profile root inside the output folder, removed when the run ends.
            if (!Program.ProfileRootGiven)
            {
                Program.Profile = Path.Combine(this.outputFolder, "profile-temporary");
                ownsProfile = true;
            }
            starter.Interval = 300;
            starter.Tick += delegate { starter.Stop(); RunAll(); };
            starter.Start();
        }

        private readonly Dictionary<string, object> report = new Dictionary<string, object>();
        private bool ownsProfile;

        // Removes the temporary profile root this run created; anything still locked by a closing browser is left for later.
        private void RemoveTemporaryProfile()
        {
            if (!ownsProfile) return;
            try
            {
                string folder = Program.Profile;
                if (Directory.Exists(folder)) Directory.Delete(folder, true);
            }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }

        private async void RunAll()
        {
            // Watchdog: a stalled step must still leave a report behind (the run so far) and end the process.
            var watchdog = new System.Windows.Forms.Timer();
            watchdog.Interval = 35 * 60 * 1000;
            watchdog.Tick += delegate
            {
                report["error"] = "watchdog: the self-test did not finish within 35 minutes";
                report["finished_local"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
                WriteReports(report);
                RemoveTemporaryProfile();
                ExitThread();
            };
            watchdog.Start();
            try
            {
                script = ReadEmbedded("Oryvia.Desktop.SelfTestScript");
                report["started_local"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
                report["control_listener"] = ControlListenerCheck();
                // Five cold starts per transport. The first pipe start runs every page check; the first HTTP start runs the
                // route sweep only, so the two transports can be compared route by route.
                string[] plan = Program.SelfTestStarts > 0
                    ? Enumerable.Repeat("pipe", Program.SelfTestStarts).ToArray()
                    : Program.SelfTestQuick
                        ? new[] { "pipe" }
                        : new[] { "pipe", "pipe", "pipe", "pipe", "pipe", "http", "http", "http", "http", "http" };
                bool startsOnly = Program.SelfTestStarts > 0;
                for (int i = 0; i < plan.Length; i++)
                {
                    runs.Add(await RunOnce(plan[i], i + 1, !startsOnly && i == 0, !startsOnly && i == 5));
                    report["runs"] = runs;
                    WriteReports(report);
                }
                report["parity"] = Parity();
                report["timings"] = TimingSummary();
                report["summary"] = Summarise();
                report["finished_local"] = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss", CultureInfo.InvariantCulture);
                report["verdict"] = Verdict();
                report["pending_cases"] = PendingCases();
            }
            catch (Exception ex)
            {
                report["error"] = ex.GetBaseException().Message;
            }
            watchdog.Stop();
            WriteReports(report);
            RemoveTemporaryProfile();
            ExitThread();
        }

        // ---------------------------------------------------------------- one start-up

        private async Task<Dictionary<string, object>> RunOnce(string transport, int index, bool full, bool routesOnly)
        {
            Program.Transport = transport == "pipe" ? BridgeTransport.Pipe : BridgeTransport.Http;
            var row = new Dictionary<string, object>();
            row["transport"] = transport;
            row["run"] = index;
            row["full_checks"] = full;
            row["routes_only"] = routesOnly;
            // Start only when the machine is quiet (other sessions run their own work on this computer).
            row["quiet_gate"] = await WaitForQuiet();
            var window = new DesktopWindow();
            window.SelfTestScript = script;
            // A fresh WebView2 profile per start: a second environment on the shared profile collides in this process.
            window.UserDataFolder = Path.Combine(outputFolder, "webview2-" + transport + "-" + index);
            double? firstPaint = null;
            window.FirstPaint += delegate(double ms) { if (firstPaint == null) firstPaint = ms; };
            var closed = new TaskCompletionSource<bool>();
            window.FormClosed += delegate { closed.TrySetResult(true); };
            var clock = Stopwatch.StartNew();
            // Every listener the process tree opens during this start, from the first request to the close.
            var coldSampler = new PortSampler();
            coldSampler.Start();
            window.Show();
            while (firstPaint == null && clock.Elapsed.TotalSeconds < 240 && !window.PhaseName.EndsWith("_error", StringComparison.Ordinal))
                await Task.Delay(50);
            row["first_paint_ms"] = firstPaint.HasValue ? (object)Math.Round(firstPaint.Value, 1) : null;
            row["timings_ms"] = window.Timings.ToDictionary(t => t.Key, t => (object)Math.Round(t.Value, 1));
            row["phase"] = window.PhaseName;
            row["last_failure"] = window.LastFailure;
            int? enginePid = window.Engine != null && window.Engine.Pid > 0 ? (int?)window.Engine.Pid : null;
            string engineRoot = window.Engine != null ? window.Engine.Root : null;
            // The profile in use, and the request rule's check under it: the page asks for an outside address, and the shell
            // must refuse it, so the address is in the blocked list and the fetch fails.
            row["browser_profile"] = Program.BrowserProfile;
            row["browser_profile_given"] = Program.BrowserProfileGiven;
            if (firstPaint.HasValue && window.View != null && window.View.CoreWebView2 != null)
            {
                row["bootstrap_ready"]=await WaitUntil(async delegate {
                    return await JsBool(window.View.CoreWebView2,
                        "window.__oryviaBoot?.state==='ok'&&Boolean(window.WorkstationQA?.S?.bootstrap?.token)");
                }, 20000);
                await JsBool(window.View.CoreWebView2, "window.__st.outsideProbe()");
                await Task.Delay(3000);
                row["outside_probe_result"] = await JsString(window.View.CoreWebView2, "window.__st.outsideResult()");
                row["outside_probe_blocked"] = window.BlockedRequests.Any(u => u.Contains("outside.invalid/oryvia-probe"));
            }
            if ((full || routesOnly) && firstPaint.HasValue)
            {
                string homeImage=Path.Combine(outputFolder,"first-home-"+transport+".png");
                using(var image=File.Create(homeImage))
                    await window.View.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
                await FullChecks(window, row, routesOnly);
                row["assistant_popup"] = await CheckAssistantWindow(window);
            }
            if (window.Pages != null)
            {
                // Per request: how long the engine took to answer. The slowest requests show where a slow start goes.
                row["requests"] = window.Pages.ResponseMs.Count;
                row["engine_answer_sum_ms"] = window.Pages.ResponseMs.Sum(r => r.Value);
                row["slowest_requests_ms"] = window.Pages.ResponseMs.OrderByDescending(r => r.Value).Take(8).Select(r => r.Key + " " + r.Value + " ms").ToList();
                // When WebView2 started reading each buffered body, and when it finished, measured from the page's start.
                row["handoffs_slowest"] = window.Pages.HandoffSummary(8);
                int minWorkers, minIo;
                System.Threading.ThreadPool.GetMinThreads(out minWorkers, out minIo);
                row["thread_pool_min_workers"] = minWorkers;
                row["processor_count"] = Environment.ProcessorCount;
            }
            // Keep the window open for the hold (a listener can open after first paint), with the sampler running.
            if (Program.SelfTestHold > 0) await Task.Delay(Program.SelfTestHold * 1000);
            coldSampler.Stop();
            row["cold_listeners"] = coldSampler.Result();
            // WP-44: the attention state with the window open, then after it closed (the sleep block must be released by then).
            row["runtime_state"] = window.RuntimeState;
            // Every request the shell refused, and the full timeline of every request this start handed to WebView2.
            row["blocked_requests"] = new List<string>(window.BlockedRequests);
            if (window.Pages != null)
                File.WriteAllLines(Path.Combine(outputFolder, "timeline-" + transport + "-" + index + ".txt"), window.Pages.HandoffTimeline(), new UTF8Encoding(false));
            if (window.Attention != null) row["attention_before_close"] = window.Attention.Snapshot();
            // Close: the pipe engine stops on end of stdin; the HTTP engine keeps running, as it does today.
            Form[] childWindows = window.OwnedForms;
            window.Close();
            await Task.WhenAny(closed.Task, Task.Delay(30000));
            if (row.ContainsKey("assistant_popup"))
                row["child_windows_closed"] = childWindows.Length > 0 && childWindows.All(child => child.IsDisposed || !child.Visible);
            if (window.Attention != null)
            {
                row["attention_after_close"] = window.Attention.Snapshot();
                row["sleep_held_after_close"] = SleepBlock.Held;
            }
            if (enginePid.HasValue)
            {
                if (transport == "http") StopHttpEngine(enginePid.Value, row);
                else row["engine_exited_after_close"] = await WaitForExit(enginePid.Value, 15000);
            }
            return row;
        }

        // The HTTP engine is the one this run started (identified by pid and identity). Stop it here so the next
        // run measures a cold start.
        private static void StopHttpEngine(int pid, Dictionary<string, object> row)
        {
            try
            {
                Process p = Process.GetProcessById(pid);
                p.Kill();
                p.WaitForExit(15000);
                row["engine_stopped_by_selftest"] = true;
            }
            catch (ArgumentException) { row["engine_stopped_by_selftest"] = "already exited"; }
            catch (InvalidOperationException) { row["engine_stopped_by_selftest"] = "already exited"; }
        }

        private static async Task<bool> WaitForExit(int pid, int timeoutMs)
        {
            var clock = Stopwatch.StartNew();
            while (clock.ElapsedMilliseconds < timeoutMs)
            {
                try { if (Process.GetProcessById(pid).HasExited) return true; }
                catch (ArgumentException) { return true; }
                await Task.Delay(200);
            }
            return false;
        }

        // ---------------------------------------------------------------- the page checks (first pipe run)

        private async Task FullChecks(DesktopWindow window, Dictionary<string, object> row, bool routesOnly)
        {
            CoreWebView2 core = window.View.CoreWebView2;
            var sampler = new PortSampler();
            sampler.Start();
            try
            {
                await WaitUntil(async delegate { return await JsBool(core, "!!document.getElementById('app')"); }, 60000);
                row["routes"] = await CheckRoutes(window, core);
                if (routesOnly) return;
                row["gwas"] = await CheckGwas(window, core);
                row["download"] = await CheckDownload(window, core);
                row["video"] = await CheckVideo(window, core);
                row["contract"] = await CheckContract(core);
            }
            finally
            {
                sampler.Stop();
                row["listeners"] = sampler.Result();
            }
        }

        private async Task<Dictionary<string, object>> CheckRoutes(DesktopWindow window, CoreWebView2 core)
        {
            var ids = json.DeserializeObject(await JsString(core, "JSON.stringify(window.OryviaRoutes.ids())")) as object[];
            var rows = new List<object>();
            int rendered = 0, withErrors = 0;
            foreach (object item in ids ?? new object[0])
            {
                string id = (string)item;
                int start = window.HostResponses.Count;
                await JsString(core, "window.__st.go(" + Quote(id) + ")");
                bool ok = await WaitUntil(async delegate { return await JsBool(core, "window.__st.rendered(" + Quote(id) + ")"); }, 8000);
                await Task.Delay(700);
                var errors = json.DeserializeObject(await JsString(core, "window.__st.errors()")) as Dictionary<string, object>;
                var hostFailures = new List<object>();
                foreach (KeyValuePair<string, int> response in window.HostResponses.Skip(start))
                {
                    if (response.Value >= 400) hostFailures.Add(response.Key + " " + response.Value);
                }
                string observed = await JsString(core, "window.__st.observed()");
                int failures = ((object[])errors["console"]).Length + ((object[])errors["fetch"]).Length + hostFailures.Count;
                var entry = new Dictionary<string, object>();
                entry["id"] = id;
                entry["rendered"] = ok;
                entry["page"] = PageOf(observed);
                entry["console_errors"] = errors["console"];
                entry["fetch_failures"] = errors["fetch"];
                entry["host_failures"] = hostFailures;
                entry["failures"] = failures;
                rows.Add(entry);
                if (ok) rendered++;
                if (failures > 0) withErrors++;
            }
            var result = new Dictionary<string, object>();
            result["total"] = rows.Count;
            result["rendered"] = rendered;
            result["routes_with_failures"] = withErrors;
            result["rows"] = rows;
            return result;
        }

        private async Task<Dictionary<string, object>> CheckGwas(DesktopWindow window, CoreWebView2 core)
        {
            var result = new Dictionary<string, object>();
            // The page's own wizard in the population view: "Load synthetic example" fills the tray, Next moves through the
            // steps, and Run starts the analysis. The host confirms the run by reading the run list through the pipe.
            await JsString(core, "window.__st.go('population')");
            await Task.Delay(2000);
            // The page may open on its Results tab; the new-analysis tab is where the run button lives.
            result["new_tab_clicked"] = await JsBool(core, "window.__st.clickVisible('[data-gs-tab=\"new\"]')");
            await Task.Delay(1500);
            result["example_clicked"] = await WaitUntil(async delegate { return await JsBool(core, "window.__st.clickVisible('#gsExample')"); }, 30000);
            await Task.Delay(2500);
            var before = await Task.Run(() => RunIds(window));
            // Repeat runs in the same disposable installation need a fresh job to test queue notifications.
            string cutoff = (0.017m + (before.Count % 1000) * 0.00001m).ToString("0.00000", CultureInfo.InvariantCulture);
            result["example_maf_min"] = cutoff;
            // The input, settings and run sections share one page. Wait for the upload and fit plan.
            bool runReady = await WaitUntil(async delegate { return await JsBool(core, "window.__st.gwasRunReady()"); }, 60000);
            bool paramChanged = runReady && await JsBool(core, "window.__st.setParam('gs_maf_min'," + Quote(cutoff) + ")");
            if (paramChanged)
            {
                await Task.Delay(1000);
                runReady = await WaitUntil(async delegate { return await JsBool(core, "window.__st.gwasRunReady()"); }, 30000);
            }
            result["reached_run_step"] = runReady;
            result["param_changed"] = paramChanged;
            if (!runReady)
            {
                result["snapshot"] = await JsString(core, "window.__st.snapshot(600)");
                return result;
            }
            int responsesBeforeStart = window.HostResponses.Count;
            bool started = await JsBool(core, "window.__st.clickVisible('#gsRun')");
            result["start_clicked"] = started;
            await Task.Delay(4000);
            // What the page's Run request got back (the run itself is confirmed by the run list below).
            result["responses_after_start"] = window.HostResponses.Skip(responsesBeforeStart)
                .Select(r => r.Key + " " + r.Value)
                .Take(20).ToList();
            if (!started)
            {
                result["snapshot"] = await JsString(core, "window.__st.snapshot(600)");
                return result;
            }
            var clock = Stopwatch.StartNew();
            string runId = null, status = null;
            await WaitUntil(async delegate
            {
                var runs = await Task.Run(() => RunList(window));
                foreach (Dictionary<string, object> run in runs)
                {
                    string id = run.ContainsKey("id") ? run["id"] as string : null;
                    if (id == null || before.Contains(id)) continue;
                    runId = id;
                    status = run.ContainsKey("status") ? run["status"] as string : null;
                    break;
                }
                return status == "complete" || status == "failed" || status == "error";
            }, 120000);
            // WP-44: the run has ended; allow two poll intervals and a margin, then read what the attention behaviours did.
            await Task.Delay(7000);
            if (window.Attention != null) result["attention"] = window.Attention.Snapshot();
            result["run_id"] = runId;
            result["status"] = status;
            result["elapsed_ms"] = clock.ElapsedMilliseconds;
            result["completed"] = status == "complete";
            if (runId == null) result["snapshot"] = await JsString(core, "window.__st.snapshot(600)");
            return result;
        }

        // The engine's run list, read by the host through the bridge (the host holds the per-launch token).
        private static List<Dictionary<string, object>> RunList(DesktopWindow window)
        {
            var rows = new List<Dictionary<string, object>>();
            PipeResponse response = window.Engine.Bridge.Forward("GET", "/api/v1/runs", new List<KeyValuePair<string, string>>(), null, null);
            try
            {
                string text = new StreamReader(response.Body, Encoding.UTF8).ReadToEnd();
                var document = new JavaScriptSerializer().DeserializeObject(text) as Dictionary<string, object>;
                var list = document != null && document.ContainsKey("runs") ? document["runs"] as object[] : null;
                if (list != null)
                    foreach (object item in list)
                        if (item is Dictionary<string, object>) rows.Add((Dictionary<string, object>)item);
            }
            finally
            {
                response.Body.Dispose();
            }
            return rows;
        }

        private static HashSet<string> RunIds(DesktopWindow window)
        {
            return new HashSet<string>(RunList(window).Where(r => r.ContainsKey("id") && r["id"] is string).Select(r => (string)r["id"]));
        }

        private async Task<Dictionary<string, object>> CheckDownload(DesktopWindow window, CoreWebView2 core)
        {
            var result = new Dictionary<string, object>();
            string target = Path.Combine(outputFolder, "download_workflow_phenotype.tsv");
            result["target"] = target;
            var finished = new TaskCompletionSource<bool>();
            string status = null; long bytes = 0; string path = null;
            Action<string, string, long> handler = delegate(string s, string p, long b) { status = s; path = p; bytes = b; finished.TrySetResult(true); };
            window.Pages.SaveFinished += handler;
            var driver = new SaveDialogDriver(target);
            driver.Start();
            // The dialog opens in the output folder, so the file lands there, not in the user's folders.
            PageBridge.SaveInitialFolder = outputFolder;
            await JsString(core, "window.__st.save('/templates/workflow_phenotype.tsv','download_workflow_phenotype.tsv')");
            await Task.WhenAny(finished.Task, Task.Delay(60000));
            driver.Stop();
            result["message_log"] = window.Pages.MessageLog.ToList();
            result["page_messages"] = await JsString(core, "window.__st.messages()");
            window.Pages.SaveFinished -= handler;
            result["dialog_driven"] = driver.Handled;
            result["driver_log"] = driver.Diagnostics;
            result["saved_to"] = path;
            if (!driver.Handled) result["dialog_children"] = driver.Diagnostics;
            result["status"] = status;
            result["bytes"] = bytes;
            result["saved_path_matches"] = path == target;
            string source = Path.Combine(window.Engine.Root, "templates", "workflow_phenotype.tsv");
            result["source_sha256"] = File.Exists(source) ? Sha256(source) : null;
            result["saved_sha256"] = File.Exists(target) ? Sha256(target) : null;
            result["matches_source"] = File.Exists(source) && File.Exists(target) && Sha256(source) == Sha256(target);
            return result;
        }

        private async Task<Dictionary<string, object>> CheckVideo(DesktopWindow window, CoreWebView2 core)
        {
            var result = new Dictionary<string, object>();
            await JsString(core, "window.__st.videoStart()");
            Dictionary<string, object> state = null;
            await WaitUntil(async delegate
            {
                state = json.DeserializeObject(await JsString(core, "window.__st.videoState()")) as Dictionary<string, object>;
                return state != null && state["duration"] != null && Convert.ToInt32(state["readyState"], CultureInfo.InvariantCulture) >= 2;
            }, 30000);
            if (state == null || state["duration"] == null) { result["loaded"] = false; return result; }
            double duration = Convert.ToDouble(state["duration"], CultureInfo.InvariantCulture);
            await WaitUntil(async delegate
            {
                state = json.DeserializeObject(await JsString(core, "window.__st.videoState()")) as Dictionary<string, object>;
                return Convert.ToDouble(state["currentTime"], CultureInfo.InvariantCulture) > 0.5;
            }, 15000);
            double target = Math.Min(duration * 0.5, Math.Max(0, duration - 1.5));
            await JsString(core, "window.__st.videoSeek(" + target.ToString(CultureInfo.InvariantCulture) + ")");
            bool reached = await WaitUntil(async delegate
            {
                state = json.DeserializeObject(await JsString(core, "window.__st.videoState()")) as Dictionary<string, object>;
                return Convert.ToDouble(state["currentTime"], CultureInfo.InvariantCulture) > target + 0.3;
            }, 20000);
            result["loaded"] = true;
            result["duration_s"] = Math.Round(duration, 2);
            result["seek_target_s"] = Math.Round(target, 2);
            result["current_time_s"] = Math.Round(Convert.ToDouble(state["currentTime"], CultureInfo.InvariantCulture), 2);
            result["played_past_seek"] = reached;
            result["error_code"] = state["errorCode"];
            result["media_206_responses"] = window.Pages.Responses.Count(r => r.Key == "/media/rice-leaf-loop-1080p.mp4" && r.Value == 206);
            await JsString(core, "window.__st.videoRemove()");
            return result;
        }

        private async Task<Dictionary<string, object>> CheckAssistantWindow(DesktopWindow window)
        {
            var result = new Dictionary<string, object>();
            var core = window.View.CoreWebView2;
            await JsString(core, "window.__st.go('home')");
            result["link_clicked"] = await WaitUntil(async delegate {
                return await JsBool(core, "window.__st.clickVisible('#home-research a[href=\"/assistant\"]')");
            }, 12000);
            WebView2 child = null;
            bool ready = await WaitUntil(async delegate {
                child = window.OwnedForms.SelectMany(form => form.Controls.OfType<WebView2>()).FirstOrDefault();
                return child != null && child.CoreWebView2 != null
                    && await JsBool(child.CoreWebView2, "location.pathname==='/assistant' && !!document.querySelector('#research-composer textarea')");
            }, 20000);
            result["composer_ready"] = ready;
            if (!ready) return result;
            string question = "同一批表型从米换成厘米，残差方差和标准误分别怎么转换？";
            await JsString(child.CoreWebView2, "(function(){var f=document.querySelector('#research-composer'),x=f.querySelector('textarea');x.value=" +
                Quote(question) + ";x.dispatchEvent(new Event('input',{bubbles:true}));f.querySelector('[type=submit]').click();return true;})()");
            string answer = "";
            bool correct = await WaitUntil(async delegate {
                answer = await JsString(child.CoreWebView2, "(function(){var a=document.querySelectorAll('.rc-turn:not([data-pending]) .rc-answer');return a.length?a[a.length-1].textContent:'';})()");
                return System.Text.RegularExpressions.Regex.IsMatch(answer ?? "", @"\b100\b")
                    && System.Text.RegularExpressions.Regex.IsMatch(answer ?? "", @"10[ ,\u00a0\u202f]?000");
            }, 30000);
            result["question"] = question;
            result["answer"] = answer;
            result["conversion_verified"] = correct;
            return result;
        }

        private async Task<Dictionary<string, object>> CheckContract(CoreWebView2 core)
        {
            var result = new Dictionary<string, object>();
            await JsString(core, "window.__st.streamContract()");
            var all = new List<Dictionary<string, object>>();
            await WaitUntil(async delegate
            {
                var batch = json.DeserializeObject(await JsString(core, "window.__st.messages()")) as object[];
                if (batch != null) foreach (object item in batch) all.Add(item as Dictionary<string, object>);
                bool ended = all.Any(m => m != null && IdOf(m) == "contract-ok" && (string)m["type"] == "end");
                bool reused = all.Any(m => m != null && IdOf(m) == "contract-abort" && (string)m["type"] == "end");
                int rejected = all.Count(m => m != null && (string)m["type"] == "rejected");
                return ended && reused && rejected >= 4;
            }, 30000);
            var heads = all.Where(m => m != null && IdOf(m) == "contract-ok").Select(m => (string)m["type"]).ToList();
            result["ok_stream_sequence"] = heads;
            result["aborted_and_reused"] = all.Any(m => m != null && IdOf(m) == "contract-abort"
                && (string)m["type"] == "error" && m.ContainsKey("data") && (string)m["data"] == "aborted")
                && all.Any(m => m != null && IdOf(m) == "contract-abort" && (string)m["type"] == "end");
            result["rejections"] = all.Where(m => m != null && (string)m["type"] == "rejected").Select(m => m["reason"]).ToList();
            return result;
        }

        // ---------------------------------------------------------------- helpers

        private static async Task<bool> WaitUntil(Func<Task<bool>> condition, int timeoutMs)
        {
            var clock = Stopwatch.StartNew();
            while (clock.ElapsedMilliseconds < timeoutMs)
            {
                if (await condition()) return true;
                await Task.Delay(200);
            }
            return false;
        }

        private async Task<bool> JsBool(CoreWebView2 core, string expression)
        {
            string raw = await core.ExecuteScriptAsync(expression);
            return raw == "true";
        }

        // ExecuteScriptAsync returns a JSON literal; a string result comes back quoted and escaped.
        private async Task<string> JsString(CoreWebView2 core, string expression)
        {
            string raw = await core.ExecuteScriptAsync(expression);
            if (raw != null && raw.StartsWith("\"", StringComparison.Ordinal)) return json.Deserialize<string>(raw);
            return raw;
        }

        private static string IdOf(Dictionary<string, object> message)
        {
            return message.ContainsKey("id") ? message["id"] as string : null;
        }

        private static string Quote(string text)
        {
            return "'" + text.Replace("\\", "\\\\").Replace("'", "\\'") + "'";
        }

        private static string Sha256(string path)
        {
            using (var sha = SHA256.Create())
            using (var stream = File.OpenRead(path))
                return BitConverter.ToString(sha.ComputeHash(stream)).Replace("-", "").ToLowerInvariant();
        }

        private static string ReadEmbedded(string name)
        {
            using (Stream stream = System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            {
                if (stream == null) throw new InvalidOperationException("The self-test page script is missing from the executable.");
                using (var reader = new StreamReader(stream, Encoding.UTF8)) return reader.ReadToEnd();
            }
        }

        // A listener this process opens must be seen by the same query the port check uses; otherwise the check proves nothing.
        private static Dictionary<string, object> ControlListenerCheck()
        {
            var listener = new TcpListener(IPAddress.Loopback, 0);
            listener.Start();
            var result = new Dictionary<string, object>();
            try
            {
                var sampler = new PortSampler();
                sampler.Sample();
                result["listeners_owned_by_this_process_seen"] = sampler.OwnedBy(Process.GetCurrentProcess().Id);
            }
            finally
            {
                listener.Stop();
            }
            return result;
        }

        // The page the app ended on: its data-page value, or the hash when the page sets none (the home page).
        private string PageOf(string observed)
        {
            var state = json.DeserializeObject(observed) as Dictionary<string, object>;
            if (state == null) return null;
            if (state.ContainsKey("page") && state["page"] != null) return (string)state["page"];
            return state.ContainsKey("hash") ? (string)state["hash"] : null;
        }

        // Samples total processor time for a moment and waits (up to 90 s) until it is below 25 percent.
        private static async Task<Dictionary<string, object>> WaitForQuiet()
        {
            var result = new Dictionary<string, object>();
            var clock = Stopwatch.StartNew();
            double cpu = -1;
            try
            {
                using (var counter = new PerformanceCounter("Processor", "% Processor Time", "_Total"))
                {
                    counter.NextValue();
                    await Task.Delay(1000);
                    cpu = counter.NextValue();
                    while (cpu > 25 && clock.Elapsed.TotalSeconds < 90)
                    {
                        await Task.Delay(2000);
                        cpu = counter.NextValue();
                    }
                }
            }
            catch (Exception ex)
            {
                result["error"] = ex.Message;
            }
            result["cpu_percent"] = Math.Round(cpu, 1);
            result["waited_ms"] = clock.ElapsedMilliseconds;
            return result;
        }

        // Route parity: the same route must end on the same page with the same failure count in both transports.
        private Dictionary<string, object> Parity()
        {
            var result = new Dictionary<string, object>();
            var pipeRun = runs.Count > 0 ? runs[0] as Dictionary<string, object> : null;
            var httpRun = runs.Count > 5 ? runs[5] as Dictionary<string, object> : null;
            if (pipeRun == null || httpRun == null || !pipeRun.ContainsKey("routes") || !httpRun.ContainsKey("routes"))
            {
                result["available"] = false;
                return result;
            }
            var pipeRows = ((Dictionary<string, object>)pipeRun["routes"])["rows"] as List<object>;
            var httpRows = ((Dictionary<string, object>)httpRun["routes"])["rows"] as List<object>;
            var table = new List<object>();
            int mismatches = 0, pipeClean = 0, httpClean = 0;
            foreach (Dictionary<string, object> p in pipeRows)
            {
                string id = (string)p["id"];
                var h = httpRows.Cast<Dictionary<string, object>>().FirstOrDefault(r => (string)r["id"] == id);
                if (h == null) { mismatches++; continue; }
                string pagePipe = (string)p["page"], pageHttp = (string)h["page"];
                int failPipe = (int)p["failures"], failHttp = (int)h["failures"];
                bool same = pagePipe == pageHttp && failPipe == failHttp;
                if (!same) mismatches++;
                if (failPipe == 0) pipeClean++;
                if (failHttp == 0) httpClean++;
                var row = new Dictionary<string, object>();
                row["route"] = id;
                row["pipe_page"] = pagePipe;
                row["http_page"] = pageHttp;
                row["pipe_failures"] = failPipe;
                row["http_failures"] = failHttp;
                row["parity"] = same;
                table.Add(row);
            }
            result["available"] = true;
            result["total"] = pipeRows.Count;
            result["mismatches"] = mismatches;
            result["clean_pipe"] = pipeClean;
            result["clean_http"] = httpClean;
            result["rows"] = table;
            return result;
        }

        // Median and range of each start-up phase, per transport.
        private Dictionary<string, object> TimingSummary()
        {
            var result = new Dictionary<string, object>();
            foreach (string transport in new[] { "pipe", "http" })
            {
                var perTransport = new Dictionary<string, object>();
                foreach (string key in new[] { "engine_answered_ms", "webview2_begin_ms", "webview2_ready_ms", "first_paint_ms" })
                {
                    var values = new List<double>();
                    foreach (Dictionary<string, object> run in runs.Cast<Dictionary<string, object>>().Where(r => (string)r["transport"] == transport))
                    {
                        if (key == "first_paint_ms")
                        {
                            if (run["first_paint_ms"] != null) values.Add(Convert.ToDouble(run["first_paint_ms"], CultureInfo.InvariantCulture));
                        }
                        else
                        {
                            var timings = run.ContainsKey("timings_ms") ? run["timings_ms"] as Dictionary<string, object> : null;
                            if (timings != null && timings.ContainsKey(key)) values.Add(Convert.ToDouble(timings[key], CultureInfo.InvariantCulture));
                        }
                    }
                    var entry = new Dictionary<string, object>();
                    entry["values_ms"] = values;
                    if (values.Count > 0)
                    {
                        entry["median_ms"] = Median(values);
                        entry["min_ms"] = values.Min();
                        entry["max_ms"] = values.Max();
                    }
                    perTransport[key] = entry;
                }
                result[transport] = perTransport;
            }
            return result;
        }

        private Dictionary<string, object> Summarise()
        {
            var summary = new Dictionary<string, object>();
            foreach (string transport in new[] { "pipe", "http" })
            {
                var times = runs.Cast<Dictionary<string, object>>()
                    .Where(r => (string)r["transport"] == transport && r["first_paint_ms"] != null)
                    .Select(r => Convert.ToDouble(r["first_paint_ms"], CultureInfo.InvariantCulture)).ToList();
                var entry = new Dictionary<string, object>();
                entry["first_paint_ms"] = times;
                if (times.Count > 0) { entry["min_ms"] = times.Min(); entry["max_ms"] = times.Max(); entry["median_ms"] = Median(times); }
                summary[transport] = entry;
            }
            return summary;
        }

        private static double Median(List<double> values)
        {
            var sorted = values.OrderBy(v => v).ToList();
            int middle = sorted.Count / 2;
            return sorted.Count % 2 == 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) * 0.5;
        }

        private Dictionary<string, object> Verdict()
        {
            var v = new Dictionary<string, object>();
            var first = runs.Count > 0 ? runs[0] as Dictionary<string, object> : null;
            var routes = first != null && first.ContainsKey("routes") ? first["routes"] as Dictionary<string, object> : null;
            var gwas = first != null && first.ContainsKey("gwas") ? first["gwas"] as Dictionary<string, object> : null;
            var download = first != null && first.ContainsKey("download") ? first["download"] as Dictionary<string, object> : null;
            var video = first != null && first.ContainsKey("video") ? first["video"] as Dictionary<string, object> : null;
            var listeners = first != null && first.ContainsKey("listeners") ? first["listeners"] as Dictionary<string, object> : null;
            v["home_received_local_service_identity"] = first == null ? NotRun
                : (object)runs.Cast<Dictionary<string,object>>().All(r=>r.ContainsKey("bootstrap_ready") && (bool)r["bootstrap_ready"]);
            // A check that did not run (a starts-only run, or a step that never reached it) reads "not run", never false.
            v["routes_33_clean"] = routes == null ? NotRun : (object)((int)routes["total"] == 33 && (int)routes["routes_with_failures"] == 0 && (int)routes["rendered"] == 33);
            v["gwas_completed"] = gwas == null ? NotRun : (object)(gwas.ContainsKey("completed") && (bool)gwas["completed"]);
            v["download_saved_identical"] = download == null ? NotRun : (object)(download.ContainsKey("matches_source") && (bool)download["matches_source"]);
            v["video_played_past_seek"] = video == null ? NotRun : (object)(video.ContainsKey("played_past_seek") && (bool)video["played_past_seek"]);
            v["no_listening_port_in_tree"] = listeners == null ? NotRun : (object)((bool)listeners["pass"]);
            // The offline claim: no remote contact at all from the process tree (loopback included).
            v["no_outgoing_contacts_in_tree"] = listeners == null || !listeners.ContainsKey("outgoing_contacts_in_tree") ? NotRun : (object)((int)listeners["outgoing_contacts_in_tree"] == 0);
            // The engine's start-up probes, run after first paint, must have passed (a broken runtime is not silent).
            v["runtime_check_ok"] = first == null || !first.ContainsKey("runtime_state") ? NotRun : (object)((string)first["runtime_state"] == "ok");
            var contract = first == null || !first.ContainsKey("contract") ? null : first["contract"] as Dictionary<string, object>;
            v["stream_aborted_and_id_reused"] = contract == null ? NotRun : contract["aborted_and_reused"];
            var assistant = first == null || !first.ContainsKey("assistant_popup") ? null : first["assistant_popup"] as Dictionary<string, object>;
            v["assistant_window_answer"] = assistant == null ? NotRun : (object)(assistant.ContainsKey("conversion_verified") && (bool)assistant["conversion_verified"]);
            v["assistant_closed_with_owner"] = first == null || !first.ContainsKey("child_windows_closed") ? NotRun : first["child_windows_closed"];
            // The default profile is offline: asserted when the run does not choose a profile itself.
            v["default_profile_is_offline"] = first == null || !first.ContainsKey("browser_profile") ? NotRun
                : (object)(!(bool)first["browser_profile_given"] ? (string)first["browser_profile"] == "offline" : true);
            // The request rule refuses an outside address under either profile.
            v["outside_request_refused"] = first == null || !first.ContainsKey("outside_probe_result") ? NotRun
                : (object)(((string)first["outside_probe_result"]).Contains("refused") && (bool)first["outside_probe_blocked"]);
            // WP-44: the attention behaviours during and after the page-started run, and after the window closed.
            var attention = gwas != null && gwas.ContainsKey("attention") ? gwas["attention"] as Dictionary<string, object> : null;
            if (attention == null)
            {
                v["attention_taskbar_during_run"] = NotRun;
                v["attention_sleep_held_during_run"] = NotRun;
                v["attention_notice_after_run"] = NotRun;
                v["attention_sleep_released_after_run"] = NotRun;
                v["attention_sleep_released_after_close"] = NotRun;
            }
            else
            {
                var log = (List<string>)attention["events"];
                v["attention_taskbar_during_run"] = Logged(log, "taskbar indeterminate") || Logged(log, "taskbar determinate");
                v["attention_sleep_held_during_run"] = Logged(log, "sleep held");
                v["attention_notice_after_run"] = Logged(log, "tray accepted notice") || Logged(log, "window caption updated");
                v["attention_sleep_released_after_run"] = (object)(!(bool)attention["sleep_held"] && Logged(log, "sleep released"));
                v["attention_sleep_released_after_close"] = first.ContainsKey("sleep_held_after_close") ? (object)(!(bool)first["sleep_held_after_close"]) : NotRun;
            }
            return v;
        }

        private const string NotRun = "not run";

        private static bool Logged(List<string> log, string text)
        {
            return log.Any(line => line.EndsWith(" " + text, StringComparison.Ordinal));
        }

        // Cases the harness will drive once the page has the matching adapter. They are declared here so the report shows them,
        // and they are never counted as passed.
        private static List<Dictionary<string, object>> PendingCases()
        {
            return new List<Dictionary<string, object>>
            {
                Pending("document_popups", "The assistant child window is exercised. Other document window entry points are outside this run."),
                Pending("local_generation", "The clean installer exercises a real formula question in the assistant. Optional local model weights are installed and assessed separately.")
            };
        }

        private static Dictionary<string, object> Pending(string name, string reason)
        {
            return new Dictionary<string, object> { { "case", name }, { "status", "expected_pending" }, { "reason", reason } };
        }

        private void WriteReports(Dictionary<string, object> report)
        {
            File.WriteAllText(Path.Combine(outputFolder, "selftest_report.json"), json.Serialize(report), new UTF8Encoding(false));
            var md = new StringBuilder();
            md.AppendLine("# WP-45a self-test (piped shell)");
            md.AppendLine();
            md.AppendLine("Generated " + (report.ContainsKey("finished_local") ? report["finished_local"] : "(not finished)") + ". Full JSON: selftest_report.json.");
            if (report.ContainsKey("error")) md.AppendLine().AppendLine("Error: " + report["error"]);
            if (report.ContainsKey("verdict"))
            {
                md.AppendLine().AppendLine("| Check | Result |").AppendLine("|---|---|");
                foreach (KeyValuePair<string, object> item in (Dictionary<string, object>)report["verdict"])
                    md.AppendLine("| " + item.Key + " | " + item.Value + " |");
            }
            var pending = report.ContainsKey("pending_cases") ? report["pending_cases"] as List<Dictionary<string, object>> : null;
            if (pending != null)
            {
                md.AppendLine().AppendLine("Expected pending (declared, not run, never counted as passed):").AppendLine();
                foreach (Dictionary<string, object> item in pending) md.AppendLine("- " + item["case"] + ": " + item["reason"]);
            }
            var startRuns = report.ContainsKey("runs") ? report["runs"] as List<object> : null;
            if (startRuns != null)
                foreach (object entry in startRuns)
                {
                    var run = entry as Dictionary<string, object>;
                    var gwasRun = run != null && run.ContainsKey("gwas") ? run["gwas"] as Dictionary<string, object> : null;
                    var att = gwasRun != null && gwasRun.ContainsKey("attention") ? gwasRun["attention"] as Dictionary<string, object> : null;
                    if (att == null) continue;
                    md.AppendLine().AppendLine("Attention (" + run["transport"] + " start " + run["run"] + ", run " + gwasRun["run_id"] + ", status " + gwasRun["status"] + "):").AppendLine();
                    string lastNotice = att["last_notice"] as string;
                    md.AppendLine("- polls " + att["polls"] + ", poll failures " + att["poll_failures"] + ", notices shown " + att["notices_shown"] + (string.IsNullOrEmpty(lastNotice) ? "" : ": " + lastNotice));
                    md.AppendLine("- sleep block held after the run ended: " + att["sleep_held"] + "; taskbar progress on: " + att["taskbar_active"] + "; sleep block held after the window closed: " + run["sleep_held_after_close"]);
                    foreach (string line in (List<string>)att["events"]) md.AppendLine("  - " + line);
                }
            var parity = report.ContainsKey("parity") ? report["parity"] as Dictionary<string, object> : null;
            if (parity != null && parity.ContainsKey("rows"))
            {
                md.AppendLine().AppendLine("Route parity (pipe start 1 against http start 1). A route passes when both transports end on the same page with the same failure count (console, fetch and host responses).").AppendLine();
                md.AppendLine("| route | pipe: page | http: page | pipe failures | http failures | parity |").AppendLine("|---|---|---|---|---|---|");
                foreach (Dictionary<string, object> row in (List<object>)parity["rows"])
                    md.AppendLine("| " + row["route"] + " | " + row["pipe_page"] + " | " + row["http_page"] + " | " + row["pipe_failures"] + " | " + row["http_failures"] + " | " + ((bool)row["parity"] ? "same" : "DIFFERENT") + " |");
            }
            var timings = report.ContainsKey("timings") ? report["timings"] as Dictionary<string, object> : null;
            if (timings != null)
            {
                md.AppendLine().AppendLine("Start-up phases, milliseconds from the start of Connect (median, range, count):").AppendLine();
                foreach (KeyValuePair<string, object> transport in timings)
                    foreach (KeyValuePair<string, object> phase in (Dictionary<string, object>)transport.Value)
                    {
                        var v = (Dictionary<string, object>)phase.Value;
                        var values = (List<double>)v["values_ms"];
                        string line = values.Count == 0 ? "no data" : Median(values).ToString("0", CultureInfo.InvariantCulture) + " (" + ((double)v["min_ms"]).ToString("0", CultureInfo.InvariantCulture) + " to " + ((double)v["max_ms"]).ToString("0", CultureInfo.InvariantCulture) + ", n=" + values.Count + ")";
                        md.AppendLine("- " + transport.Key + " " + phase.Key + ": " + line);
                    }
            }
            if (report.ContainsKey("summary"))
            {
                md.AppendLine().AppendLine("First paint (ms, each start cold, one new WebView2 profile per start):").AppendLine();
                foreach (KeyValuePair<string, object> item in (Dictionary<string, object>)report["summary"])
                {
                    var s = (Dictionary<string, object>)item.Value;
                    var times = (List<double>)s["first_paint_ms"];
                    md.AppendLine("- " + item.Key + ": " + string.Join(", ", times.Select(t => t.ToString("0", CultureInfo.InvariantCulture))) + (s.ContainsKey("median_ms") ? " (median " + ((double)s["median_ms"]).ToString("0", CultureInfo.InvariantCulture) + ")" : ""));
                }
            }
            File.WriteAllText(Path.Combine(outputFolder, "selftest_report.md"), md.ToString(), new UTF8Encoding(false));
        }
    }

    /// <summary>Samples TCP endpoints owned by this process tree. A listener is State LISTEN, or an endpoint without a remote end.</summary>
    internal sealed class PortSampler
    {
        private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
        private readonly HashSet<string> hits = new HashSet<string>();
        private readonly HashSet<string> statesSeen = new HashSet<string>();
        private int samples, treeMax;
        // Each listener in the tree, with its owner's name, parent and command line, read once when first seen.
        private readonly List<string> owners = new List<string>();
        // Every remote contact (any state with a remote end) and every bound-but-not-listening socket of the tree, once each.
        private readonly List<string> contacts = new List<string>();
        private readonly HashSet<string> contactKeys = new HashSet<string>();
        private readonly List<string> boundList = new List<string>();
        private readonly HashSet<string> boundKeys = new HashSet<string>();
        private readonly HashSet<int> pidsSeen = new HashSet<int>();
        private readonly Dictionary<int, string> kinds = new Dictionary<int, string>();

        // "pid name type": a WebView2 child's type comes from its command line (--type=renderer, gpu-process, utility ...).
        private string KindOf(int pid)
        {
            string kind;
            if (kinds.TryGetValue(pid, out kind)) return kind;
            string text = DescribeProcess(pid);
            string name = Between(text, "name=", " parent=") ?? "?";
            string type = Between(text, "process_type=", " cmd=") ?? "?";
            kind = pid + " " + name + " " + (name.IndexOf("msedgewebview2", StringComparison.OrdinalIgnoreCase) >= 0 ? type : "-");
            kinds[pid] = kind;
            return kind;
        }

        private static string Between(string text, string start, string end)
        {
            int a = text.IndexOf(start, StringComparison.Ordinal);
            if (a < 0) return null;
            a += start.Length;
            int b = text.IndexOf(end, a, StringComparison.Ordinal);
            return b < 0 ? text.Substring(a) : text.Substring(a, b - a);
        }

        // netstat -ano -p TCP, LISTENING rows of the processes seen in the tree: a cross-check of the listener rule.
        private List<string> NetstatListening()
        {
            var lines = new List<string>();
            try
            {
                var start = new ProcessStartInfo("netstat", "-ano -p TCP") { UseShellExecute = false, RedirectStandardOutput = true, CreateNoWindow = true };
                using (var netstat = Process.Start(start))
                {
                    string text = netstat.StandardOutput.ReadToEnd();
                    netstat.WaitForExit(5000);
                    foreach (string raw in text.Split('\n'))
                    {
                        string line = raw.Trim();
                        if (line.IndexOf("LISTENING", StringComparison.Ordinal) < 0) continue;
                        string[] columns = line.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
                        int pid;
                        if (columns.Length >= 5 && int.TryParse(columns[columns.Length - 1], out pid) && pidsSeen.Contains(pid)) lines.Add(line);
                    }
                }
            }
            catch (Exception ex)
            {
                lines.Add("netstat failed: " + ex.Message);
            }
            return lines;
        }

        // Whether anything accepts a connection on the listener. An all-interfaces listener is tried on loopback, and its
        // address is reported as 0.0.0.0, which is the case the claim forbids.
        private static string TryConnect(string address, int port)
        {
            try
            {
                using (var client = new System.Net.Sockets.TcpClient())
                {
                    var attempt = client.BeginConnect(address == "0.0.0.0" || address == "::" ? "127.0.0.1" : address, port, null, null);
                    bool answered = attempt.AsyncWaitHandle.WaitOne(1000);
                    return answered && client.Connected ? "accepts" : "no answer in 1 s";
                }
            }
            catch (Exception ex)
            {
                return "refused (" + ex.GetBaseException().Message + ")";
            }
        }

        private static string DescribeProcess(int pid)
        {
            try
            {
                var searcher = new System.Management.ManagementObjectSearcher("SELECT ProcessId, ParentProcessId, Name, CommandLine FROM Win32_Process WHERE ProcessId = " + pid);
                foreach (System.Management.ManagementObject p in searcher.Get())
                {
                    string cmd = p["CommandLine"] as string ?? "";
                    int at = cmd.IndexOf("--type=", StringComparison.Ordinal);
                    string type = "browser";
                    if (at >= 0)
                    {
                        int end = cmd.IndexOf(' ', at);
                        type = cmd.Substring(at + 7, (end < 0 ? cmd.Length : end) - at - 7);
                    }
                    return "name=" + p["Name"] + " parent=" + p["ParentProcessId"] + " process_type=" + type + " cmd=" + cmd;
                }
            }
            catch (Exception ex)
            {
                return "unknown (" + ex.GetBaseException().Message + ")";
            }
            return "gone before it could be read";
        }

        internal void Start()
        {
            timer.Interval = 500;
            timer.Tick += delegate { Sample(); };
            timer.Start();
            Sample();
        }

        internal void Stop()
        {
            timer.Stop();
            timer.Dispose();
        }

        internal void Sample()
        {
            HashSet<int> tree = ProcessTree(Process.GetCurrentProcess().Id);
            samples++;
            if (tree.Count > treeMax) treeMax = tree.Count;
            foreach (int member in tree) pidsSeen.Add(member);
            foreach (TcpEndpoint endpoint in Endpoints())
            {
                if (!tree.Contains(endpoint.Pid)) continue;
                statesSeen.Add(endpoint.State + (endpoint.HasRemote ? "/remote" : "/no-remote"));
                if (endpoint.IsListener)
                {
                    string key = endpoint.Pid + " " + endpoint.LocalAddress + ":" + endpoint.LocalPort;
                    if (hits.Add(key))
                        owners.Add(key + " connect " + TryConnect(endpoint.LocalAddress, endpoint.LocalPort) + " owner " + DescribeProcess(endpoint.Pid));
                }
                if (endpoint.IsBound)
                {
                    string bound = endpoint.Pid + " " + endpoint.LocalAddress + ":" + endpoint.LocalPort + " state " + endpoint.State;
                    if (boundKeys.Add(bound)) boundList.Add(bound + " kind " + KindOf(endpoint.Pid));
                }
                if (endpoint.HasRemote && endpoint.State != 2)
                {
                    string contact = KindOf(endpoint.Pid) + " " + endpoint.LocalAddress + ":" + endpoint.LocalPort
                        + " -> " + endpoint.RemoteAddress + ":" + endpoint.RemotePort + " state " + endpoint.State;
                    if (contactKeys.Add(contact) && contacts.Count < 300) contacts.Add(contact);
                }
            }
        }

        internal int OwnedBy(int pid)
        {
            return Endpoints().Count(e => e.Pid == pid && e.IsListener);
        }

        internal Dictionary<string, object> Result()
        {
            var result = new Dictionary<string, object>();
            result["samples"] = samples;
            result["process_tree_max_processes"] = treeMax;
            result["listening_endpoints_in_tree"] = hits.Count;
            result["listening_endpoint_list"] = owners.ToList();
            // Bound sockets are outgoing attempts before they connect; they are not listeners and are listed separately.
            result["bound_sockets_in_tree"] = boundList.ToList();
            result["outgoing_contacts_in_tree"] = contacts.Count;
            result["outgoing_contact_list"] = contacts.ToList();
            result["netstat_listening_in_tree"] = NetstatListening();
            result["tree_endpoint_states_seen"] = statesSeen.ToList();
            result["pass"] = samples > 0 && hits.Count == 0;
            return result;
        }

        // A child belongs to the tree only if its parent is in the tree and it started no earlier than the parent.
        // ParentProcessId is stale for orphans: the parent's pid may later be reused by an unrelated process.
        private static HashSet<int> ProcessTree(int root)
        {
            var created = new Dictionary<int, DateTime>();
            var parents = new Dictionary<int, int>();
            // A Toolhelp snapshot obtains all parent IDs in one call. Looking up start times only for
            // candidate descendants avoids running a machine-wide WMI query on the UI thread every 500 ms.
            IntPtr snapshot = CreateToolhelp32Snapshot(2, 0);
            if (snapshot == new IntPtr(-1)) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
            try
            {
                var entry = new ProcessEntry { Size = (uint)Marshal.SizeOf(typeof(ProcessEntry)) };
                if (!Process32FirstW(snapshot, ref entry)) throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
                do { parents[(int)entry.ProcessId] = (int)entry.ParentProcessId; } while (Process32NextW(snapshot, ref entry));
            }
            finally { CloseHandle(snapshot); }
            using (var process = Process.GetProcessById(root)) created[root] = process.StartTime.ToUniversalTime();
            var tree = new HashSet<int> { root };
            bool grew = true;
            while (grew)
            {
                grew = false;
                foreach (KeyValuePair<int, int> row in parents)
                {
                    if (!tree.Contains(row.Value) || tree.Contains(row.Key)) continue;
                    if (!created.ContainsKey(row.Key))
                    {
                        try { using (var process = Process.GetProcessById(row.Key)) created[row.Key] = process.StartTime.ToUniversalTime(); }
                        catch (ArgumentException) { continue; } // The child exited between the snapshot and the lookup.
                        catch (InvalidOperationException) { continue; }
                    }
                    if (created[row.Key] >= created[row.Value])
                    {
                        tree.Add(row.Key);
                        grew = true;
                    }
                }
            }
            return tree;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct ProcessEntry
        {
            public uint Size, Usage, ProcessId;
            public UIntPtr DefaultHeap;
            public uint ModuleId, Threads, ParentProcessId;
            public int BasePriority;
            public uint Flags;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string ImageName;
        }

        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint processId);
        [DllImport("kernel32.dll", ExactSpelling = true, SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern bool Process32FirstW(IntPtr snapshot, ref ProcessEntry entry);
        [DllImport("kernel32.dll", ExactSpelling = true, SetLastError = true, CharSet = CharSet.Unicode)]
        private static extern bool Process32NextW(IntPtr snapshot, ref ProcessEntry entry);
        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool CloseHandle(IntPtr handle);

        private struct TcpEndpoint
        {
            public int Pid;
            public uint State;   // MIB_TCP_STATE: 2 = LISTEN; 1 = CLOSED; 3 = SYN_SENT ... 5 = ESTABLISHED
            public bool HasRemote;
            public int LocalPort;
            public string LocalAddress;
            public string RemoteAddress;
            public int RemotePort;
            // A listener is LISTEN, and nothing else. A socket with no remote end that is not listening is a bound socket:
            // recorded separately, never counted as a listener.
            public bool IsListener { get { return State == 2; } }
            public bool IsBound { get { return State != 2 && !HasRemote; } }
        }

        private static List<TcpEndpoint> Endpoints()
        {
            var list = new List<TcpEndpoint>();
            ReadTable(false, list);
            ReadTable(true, list);
            return list;
        }

        // MIB_TCPROW_OWNER_PID (IPv4) and MIB_TCP6ROW_OWNER_PID (IPv6), table class TCP_TABLE_OWNER_PID_ALL.
        private static void ReadTable(bool ipv6, List<TcpEndpoint> into)
        {
            int size = 0;
            int af = ipv6 ? 23 : 2;
            uint result = GetExtendedTcpTable(IntPtr.Zero, ref size, false, af, 5, 0);
            if (result != 122 && result != 0) return;
            IntPtr buffer = Marshal.AllocHGlobal(size);
            try
            {
                if (GetExtendedTcpTable(buffer, ref size, false, af, 5, 0) != 0) return;
                int count = Marshal.ReadInt32(buffer);
                int rowSize = ipv6 ? 56 : 24;
                for (int i = 0; i < count; i++)
                {
                    IntPtr row = IntPtr.Add(buffer, 4 + i * rowSize);
                    var e = new TcpEndpoint();
                    if (ipv6)
                    {
                        // ucLocalAddr 0, LocalScopeId 16, LocalPort 20, ucRemoteAddr 24, RemoteScopeId 40, RemotePort 44, State 48, OwningPid 52.
                        e.State = (uint)Marshal.ReadInt32(row, 48);
                        e.LocalPort = ((Marshal.ReadInt32(row, 20) & 0xFF) << 8) | ((Marshal.ReadInt32(row, 20) >> 8) & 0xFF);
                        e.HasRemote = !IsZero(row, 24, 16) || Marshal.ReadInt32(row, 44) != 0;
                        e.LocalAddress = new System.Net.IPAddress(ReadBytes(row, 0, 16)).ToString();
                        e.RemoteAddress = new System.Net.IPAddress(ReadBytes(row, 24, 16)).ToString();
                        e.RemotePort = ((Marshal.ReadInt32(row, 44) & 0xFF) << 8) | ((Marshal.ReadInt32(row, 44) >> 8) & 0xFF);
                        e.Pid = Marshal.ReadInt32(row, 52);
                    }
                    else
                    {
                        e.State = (uint)Marshal.ReadInt32(row, 0);
                        e.LocalPort = ((Marshal.ReadInt32(row, 8) & 0xFF) << 8) | ((Marshal.ReadInt32(row, 8) >> 8) & 0xFF);
                        e.HasRemote = Marshal.ReadInt32(row, 12) != 0 || Marshal.ReadInt32(row, 16) != 0;
                        e.LocalAddress = new System.Net.IPAddress(ReadBytes(row, 4, 4)).ToString();
                        e.RemoteAddress = new System.Net.IPAddress(ReadBytes(row, 12, 4)).ToString();
                        e.RemotePort = ((Marshal.ReadInt32(row, 16) & 0xFF) << 8) | ((Marshal.ReadInt32(row, 16) >> 8) & 0xFF);
                        e.Pid = Marshal.ReadInt32(row, 20);
                    }
                    into.Add(e);
                }
            }
            finally
            {
                Marshal.FreeHGlobal(buffer);
            }
        }

        private static bool IsZero(IntPtr row, int offset, int length)
        {
            for (int i = 0; i < length; i++) if (Marshal.ReadByte(row, offset + i) != 0) return false;
            return true;
        }

        private static byte[] ReadBytes(IntPtr row, int offset, int length)
        {
            var bytes = new byte[length];
            Marshal.Copy(IntPtr.Add(row, offset), bytes, 0, length);
            return bytes;
        }

        [DllImport("iphlpapi.dll", SetLastError = true)]
        private static extern uint GetExtendedTcpTable(IntPtr table, ref int size, bool order, int af, int tableClass, uint reserved);
    }

    /// <summary>Clicks the Save As dialog's Save button with the target path (control ids of the Explorer-style dialog).</summary>
    internal sealed class SaveDialogDriver
    {
        private const uint WM_SETTEXT = 0x000C, WM_COMMAND = 0x0111;
        private const int EN_CHANGE = 0x0300;
        // The Explorer-style Save As dialog: the file-name edit is control 1001 (class Edit) inside its combo box, seen in
        // the diagnostics of the earlier run; OK is control 1 and Cancel control 2.
        private const int FileNameEdit = 1001, IDOK = 1, IDCANCEL = 2;
        private readonly string target;
        private readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
        private readonly int pid = Process.GetCurrentProcess().Id;
        private readonly Stopwatch clock = Stopwatch.StartNew();
        internal bool Handled;

        internal SaveDialogDriver(string target) { this.target = target; }

        // Diagnostics: the visible top-level windows of this process, as class and title.
        internal static string DescribeTopLevel()
        {
            var rows = new List<string>();
            int self = Process.GetCurrentProcess().Id;
            EnumWindows(delegate(IntPtr hwnd, IntPtr l)
            {
                uint owner;
                GetWindowThreadProcessId(hwnd, out owner);
                if (owner != (uint)self || !IsWindowVisible(hwnd)) return true;
                var name = new StringBuilder(64);
                GetClassName(hwnd, name, 64);
                var text = new StringBuilder(128);
                GetWindowText(hwnd, text, 128);
                rows.Add(name + ":" + text);
                return true;
            }, IntPtr.Zero);
            return string.Join(" | ", rows.ToArray());
        }

        // The driver waits for the save dialog by its window class (#32770), its title and its file-name edit (control 1001),
        // not for a fixed time. It presses the default button only on a dialog it has matched on all three; it never presses
        // Cancel. If no dialog matches within WaitLimitMs, the wait is reported as a failure.
        private const int WaitLimitMs = 120000;
        private long nextReportMs = 1000;
        private static readonly string[] SaveTitles = { "另存为", "Save As", "Save", "保存", "Enregistrer", "Guardar", "Gorde", "Desa" };

        internal void Start()
        {
            timer.Interval = 200;
            timer.Tick += delegate
            {
                if (Handled) return;
                IntPtr dialog = FindDialog();
                if (dialog == IntPtr.Zero)
                {
                    if (clock.ElapsedMilliseconds >= nextReportMs)
                    {
                        nextReportMs += 5000;
                        Diagnostics.Add("waiting for the save dialog at " + clock.ElapsedMilliseconds + " ms; top-level: " + DescribeTopLevel());
                    }
                    if (clock.ElapsedMilliseconds > WaitLimitMs)
                    {
                        timer.Stop();
                        Diagnostics.Add("no save dialog within " + WaitLimitMs + " ms");
                    }
                    return;
                }
                var title = new StringBuilder(128);
                GetWindowText(dialog, title, 128);
                string text = title.ToString();
                bool saveTitle = Array.Exists(SaveTitles, t => text.IndexOf(t, StringComparison.OrdinalIgnoreCase) >= 0);
                IntPtr edit = FindChildWithId(dialog, FileNameEdit);
                if (!saveTitle || edit == IntPtr.Zero) return; // a dialog that is not the save dialog, or still building: keep waiting
                // The dialog opens in the output folder with the suggested name (PageBridge.SaveInitialFolder), so the
                // driver only presses its default button. Typing a full path into the edit was tried and did not change the target.
                Diagnostics.Add("save dialog matched at " + clock.ElapsedMilliseconds + " ms: class #32770, title '" + text + "', file-name edit present");
                SendMessage(dialog, WM_COMMAND, (IntPtr)IDOK, IntPtr.Zero);
                Handled = true;
                timer.Stop();
            };
            timer.Start();
        }

        internal void Stop() { timer.Stop(); timer.Dispose(); }

        // Finds the top-level dialog of this process; the file-name edit is nested in a combo box, so it is searched for recursively.
        private IntPtr FindDialog()
        {
            IntPtr found = IntPtr.Zero;
            EnumWindows(delegate(IntPtr hwnd, IntPtr l)
            {
                uint owner;
                GetWindowThreadProcessId(hwnd, out owner);
                if (owner != (uint)pid || !IsWindowVisible(hwnd)) return true;
                var name = new StringBuilder(32);
                GetClassName(hwnd, name, 32);
                if (name.ToString() != "#32770") return true;
                found = hwnd;
                return false;
            }, IntPtr.Zero);
            return found;
        }

        internal readonly List<string> Diagnostics = new List<string>();

        private void DescribeChildren(IntPtr parent)
        {
            EnumChildWindows(parent, delegate(IntPtr hwnd, IntPtr l)
            {
                var name = new StringBuilder(64);
                GetClassName(hwnd, name, 64);
                var text = new StringBuilder(128);
                GetWindowText(hwnd, text, 128);
                if (Diagnostics.Count < 80)
                    Diagnostics.Add("class=" + name + " id=" + GetDlgCtrlID(hwnd) + " text=" + text + " visible=" + IsWindowVisible(hwnd));
                return true;
            }, IntPtr.Zero);
        }

        // The first descendant with this control id and window class "Edit" (the address bar is a different class with the same id).
        private static IntPtr FindChildWithId(IntPtr parent, int id)
        {
            IntPtr found = IntPtr.Zero;
            EnumChildWindows(parent, delegate(IntPtr hwnd, IntPtr l)
            {
                if (GetDlgCtrlID(hwnd) != id) return true;
                var name = new StringBuilder(32);
                GetClassName(hwnd, name, 32);
                if (name.ToString() != "Edit") return true;
                found = hwnd;
                return false;
            }, IntPtr.Zero);
            return found;
        }

        private delegate bool EnumProc(IntPtr hwnd, IntPtr lParam);
        [DllImport("user32.dll")] private static extern bool EnumWindows(EnumProc proc, IntPtr lParam);
        [DllImport("user32.dll")] private static extern bool EnumChildWindows(IntPtr parent, EnumProc proc, IntPtr lParam);
        [DllImport("user32.dll")] private static extern int GetDlgCtrlID(IntPtr hwnd);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr hwnd, StringBuilder text, int max);
        [DllImport("user32.dll")] private static extern int GetClassName(IntPtr hwnd, StringBuilder name, int max);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint processId);
        [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr hwnd);
        [DllImport("user32.dll")] private static extern IntPtr GetDlgItem(IntPtr hwnd, int id);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr SendMessage(IntPtr hwnd, uint msg, IntPtr w, string l);
        [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr hwnd, uint msg, IntPtr w, IntPtr l);
    }
}
