// Attention.cs - what the desktop does while analyses run (WP-44, part 1). Independent of the transport: the run list
// comes from whichever transport is in use. Each behaviour can be switched off in ORYVIA_Desktop\attention.json.
// C# 5 only.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace Oryvia.Desktop
{
    /// <summary>The three switches and the poll interval. A missing or unreadable file keeps every default (on, 3 seconds).</summary>
    internal sealed class AttentionSettings
    {
        public bool TaskbarProgress = true;
        public bool KeepAwake = true;
        public bool Notify = true;
        public int PollSeconds = 2;       // while a run is active
        public int IdlePollSeconds = 5;   // while none is

        internal static AttentionSettings Load()
        {
            var settings = new AttentionSettings();
            string file = Path.Combine(Program.Support, "attention.json");
            try
            {
                if (!File.Exists(file)) return settings;
                var values = new JavaScriptSerializer().DeserializeObject(File.ReadAllText(file, Encoding.UTF8)) as Dictionary<string, object>;
                if (values == null) return settings;
                settings.TaskbarProgress = Flag(values, "taskbar_progress", settings.TaskbarProgress);
                settings.KeepAwake = Flag(values, "keep_awake", settings.KeepAwake);
                settings.Notify = Flag(values, "notify", settings.Notify);
                object poll;
                if (values.TryGetValue("poll_seconds", out poll) && poll is int && (int)poll >= 1 && (int)poll <= 60)
                    settings.PollSeconds = (int)poll;
                object idle;
                if (values.TryGetValue("idle_poll_seconds", out idle) && idle is int && (int)idle >= 1 && (int)idle <= 120)
                    settings.IdlePollSeconds = (int)idle;
            }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            catch (ArgumentException) { }
            return settings;
        }

        private static bool Flag(Dictionary<string, object> values, string key, bool fallback)
        {
            object value;
            return values.TryGetValue(key, out value) && value is bool ? (bool)value : fallback;
        }
    }

    /// <summary>The taskbar button's progress: indeterminate while work runs, none otherwise (ITaskbarList3).</summary>
    internal sealed class TaskbarState
    {
        private const int NoProgress = 0, Indeterminate = 1, Normal = 2;
        private const ulong Scale = 1000;
        private ITaskbarList3 list;
        private bool failed;

        /// <summary>Inactive: no progress. Active with a fraction (0 to 1): a determinate bar. Active without one: indeterminate.</summary>
        internal void Show(IntPtr window, bool active, double? fraction)
        {
            if (failed || window == IntPtr.Zero) return;
            try
            {
                if (list == null)
                {
                    list = (ITaskbarList3)new CTaskbarList();
                    list.HrInit();
                }
                if (!active)
                {
                    list.SetProgressState(window, NoProgress);
                }
                else if (fraction.HasValue)
                {
                    list.SetProgressState(window, Normal);
                    list.SetProgressValue(window, (ulong)Math.Round(Math.Max(0.0, Math.Min(1.0, fraction.Value)) * Scale), Scale);
                }
                else
                {
                    list.SetProgressState(window, Indeterminate);
                }
            }
            catch (COMException) { failed = true; }
            catch (InvalidCastException) { failed = true; }
        }

        [ComImport, Guid("56FDF344-FD6D-11d0-958A-006097C4A601"), ClassInterface(ClassInterfaceType.None)]
        private class CTaskbarList { }

        // The vtable prefix is the documented order; only the methods used are declared past SetProgressValue.
        [ComImport, Guid("EA1AFB91-9E28-4B86-90E9-9E9F8A5EEFAF"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface ITaskbarList3
        {
            void HrInit();
            void AddTab(IntPtr hwnd);
            void DeleteTab(IntPtr hwnd);
            void ActivateTab(IntPtr hwnd);
            void SetActiveAlt(IntPtr hwnd);
            void MarkFullscreenWindow(IntPtr hwnd, [MarshalAs(UnmanagedType.Bool)] bool fullscreen);
            void SetProgressValue(IntPtr hwnd, ulong completed, ulong total);
            void SetProgressState(IntPtr hwnd, int flags);
        }
    }

    /// <summary>Whole-machine CPU busy share (GetSystemTimes) and a wait for a quiet machine.</summary>
    internal static class MachineLoad
    {
        [StructLayout(LayoutKind.Sequential)]
        private struct FileTime
        {
            public uint Low;
            public uint High;
        }

        [DllImport("kernel32.dll")]
        private static extern bool GetSystemTimes(out FileTime idle, out FileTime kernel, out FileTime user);

        private static ulong lastTotal, lastIdle;
        private static bool sampled;

        private static ulong Ticks(FileTime time)
        {
            return ((ulong)time.High << 32) | time.Low;
        }

        /// <summary>Busy percentage since the previous call; null on the first call or when the counters cannot be read.</summary>
        internal static double? Sample()
        {
            FileTime idle, kernel, user;
            if (!GetSystemTimes(out idle, out kernel, out user)) return null;
            ulong total = Ticks(kernel) + Ticks(user);  // the kernel figure includes idle time
            ulong idleTicks = Ticks(idle);
            double? busy = null;
            if (sampled && total > lastTotal)
                busy = 100.0 * ((total - lastTotal) - (idleTicks - lastIdle)) / (total - lastTotal);
            lastTotal = total;
            lastIdle = idleTicks;
            sampled = true;
            return busy;
        }

        /// <summary>True once the machine has stayed under the limit for the given consecutive seconds; false when the timeout passes first.</summary>
        internal static async Task<bool> WaitForQuiet(double limit, int seconds, int timeoutSeconds, CancellationToken token)
        {
            Sample();
            int quiet = 0;
            for (int elapsed = 0; elapsed < timeoutSeconds; elapsed++)
            {
                await Task.Delay(1000, token);
                double? busy = Sample();
                quiet = busy.HasValue && busy.Value < limit ? quiet + 1 : 0;
                if (quiet >= seconds) return true;
            }
            return false;
        }
    }

    /// <summary>Keeps the system from sleeping while held. Held and released on the UI thread only.</summary>
    internal static class SleepBlock
    {
        private const uint EsContinuous = 0x80000000, EsSystemRequired = 0x00000001;
        internal static bool Held { get; private set; }

        internal static void Hold()
        {
            if (!Held && SetThreadExecutionState(EsContinuous | EsSystemRequired) != 0) Held = true;
        }

        internal static void Release()
        {
            if (Held) { SetThreadExecutionState(EsContinuous); Held = false; }
        }

        [DllImport("kernel32.dll")] private static extern uint SetThreadExecutionState(uint flags);
    }

    /// <summary>
    /// A tray balloon with no sound (NIIF_NOSOUND). Its click arrives as a callback message to the window.
    /// The icon stays while the balloon can be clicked; the controller removes it afterwards.
    /// </summary>
    internal sealed class TrayNotice
    {
        internal const uint CallbackMessage = 0x8001; // WM_APP + 1: a shell callback must be in the application range
        private const int NIN_BALLOONUSERCLICK = 0x405;
        private const uint NIM_ADD = 0, NIM_DELETE = 2;
        private const uint NIF_MESSAGE = 1, NIF_ICON = 2, NIF_TIP = 4, NIF_INFO = 0x10;
        private const uint NIIF_INFO = 1, NIIF_NOSOUND = 0x10;
        private readonly IntPtr window;
        private readonly IntPtr icon;
        private bool added;

        internal TrayNotice(IntPtr window, IntPtr icon)
        {
            this.window = window;
            this.icon = icon;
        }

        internal event Action Clicked;

        /// <summary>Handles the callback message. True when it was the balloon click.</summary>
        internal bool Handle(Message m)
        {
            if (m.Msg != CallbackMessage) return false;
            if ((m.LParam.ToInt64() & 0xFFFF) != NIN_BALLOONUSERCLICK) return false;
            var handler = Clicked;
            if (handler != null) handler();
            return true;
        }

        internal bool Show(string title, string text)
        {
            var data = new NOTIFYICONDATAW();
            data.cbSize = (uint)Marshal.SizeOf(typeof(NOTIFYICONDATAW));
            data.hWnd = window;
            data.uID = 1;
            data.uFlags = NIF_MESSAGE | NIF_ICON | NIF_TIP | NIF_INFO;
            data.uCallbackMessage = CallbackMessage;
            data.hIcon = icon;
            data.szTip = "ORYVIA";
            data.szInfoTitle = Truncate(title, 63);
            data.szInfo = Truncate(text, 255);
            data.dwInfoFlags = NIIF_INFO | NIIF_NOSOUND;
            data.uTimeoutOrVersion = 15000;
            try
            {
                if (added) Shell_NotifyIconW(NIM_DELETE, ref data);
                added = Shell_NotifyIconW(NIM_ADD, ref data);
                return added;
            }
            catch (DllNotFoundException) { return false; }
            catch (EntryPointNotFoundException) { return false; }
        }

        internal void Remove()
        {
            if (!added) return;
            var data = new NOTIFYICONDATAW();
            data.cbSize = (uint)Marshal.SizeOf(typeof(NOTIFYICONDATAW));
            data.hWnd = window;
            data.uID = 1;
            try { Shell_NotifyIconW(NIM_DELETE, ref data); } catch (DllNotFoundException) { }
            added = false;
        }

        private static string Truncate(string text, int max)
        {
            if (text == null) return "";
            return text.Length > max ? text.Substring(0, max) : text;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct NOTIFYICONDATAW
        {
            public uint cbSize;
            public IntPtr hWnd;
            public uint uID;
            public uint uFlags;
            public uint uCallbackMessage;
            public IntPtr hIcon;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string szTip;
            public uint dwState;
            public uint dwStateMask;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string szInfo;
            public uint uTimeoutOrVersion;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)] public string szInfoTitle;
            public uint dwInfoFlags;
            public Guid guidItem;
            public IntPtr hBalloonIcon;
        }

        [DllImport("shell32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool Shell_NotifyIconW(uint message, ref NOTIFYICONDATAW data);
    }

    /// <summary>Run-state changes from the run list: which runs are active, and which finished since the last look.</summary>
    internal sealed class RunWatch
    {
        private readonly Dictionary<string, string> active = new Dictionary<string, string>();
        private readonly Dictionary<string, double> fractions = new Dictionary<string, double>();

        internal bool AnyActive { get { return active.Count > 0; } }

        /// <summary>The share done across the active runs that report one; null when none does (the taskbar shows indeterminate).</summary>
        internal double? Fraction
        {
            get
            {
                if (fractions.Count == 0) return null;
                double sum = 0;
                foreach (double value in fractions.Values) sum += value;
                return sum / fractions.Count;
            }
        }

        // The engine's progress for a run: completed over total, when its progress record reports both.
        private static double? RowFraction(Dictionary<string, object> row)
        {
            var progress = row.ContainsKey("progress") ? row["progress"] as Dictionary<string, object> : null;
            if (progress == null || !progress.ContainsKey("completed") || !progress.ContainsKey("total")) return null;
            double completed, total;
            if (!AsNumber(progress["completed"], out completed) || !AsNumber(progress["total"], out total) || total <= 0) return null;
            return Math.Max(0.0, Math.Min(1.0, completed / total));
        }

        private static bool AsNumber(object value, out double number)
        {
            number = 0;
            if (value is int || value is long || value is double || value is decimal)
            {
                number = Convert.ToDouble(value, CultureInfo.InvariantCulture);
                return true;
            }
            return false;
        }

        /// <summary>Returns the finished runs as (name, outcome) pairs, outcome being "complete" or "failed".</summary>
        internal List<KeyValuePair<string, string>> Update(List<Dictionary<string, object>> rows)
        {
            var finished = new List<KeyValuePair<string, string>>();
            var nowActive = new Dictionary<string, string>();
            var statusById = new Dictionary<string, KeyValuePair<string, string>>();
            foreach (Dictionary<string, object> row in rows)
            {
                string id = row.ContainsKey("id") ? row["id"] as string : null;
                if (id == null) continue;
                string name = row.ContainsKey("name") && row["name"] != null ? row["name"].ToString() : id;
                string status = row.ContainsKey("status") ? row["status"] as string : null;
                statusById[id] = new KeyValuePair<string, string>(name, status);
                if (status == "queued" || status == "starting" || status == "running")
                {
                    nowActive[id] = name;
                    double? share = RowFraction(row);
                    if (share.HasValue) fractions[id] = share.Value;
                    else fractions.Remove(id);
                }
            }
            foreach (KeyValuePair<string, string> was in active)
            {
                if (nowActive.ContainsKey(was.Key)) continue;
                KeyValuePair<string, string> now;
                if (!statusById.TryGetValue(was.Key, out now)) continue;
                if (now.Value == "complete" || now.Value == "failed")
                    finished.Add(new KeyValuePair<string, string>(now.Key, now.Value));
            }
            var stale = new List<string>();
            foreach (string key in fractions.Keys) if (!nowActive.ContainsKey(key)) stale.Add(key);
            foreach (string key in stale) fractions.Remove(key);
            active.Clear();
            foreach (KeyValuePair<string, string> item in nowActive) active[item.Key] = item.Value;
            return finished;
        }
    }

    /// <summary>
    /// The engine's run list, read through whichever transport is in use. Parsed the same way for both.
    /// The pipe read is the bridge's own request; the HTTP read is a plain GET on the local address.
    /// </summary>
    internal static class RunFeed
    {
        internal static List<Dictionary<string, object>> Pipe(PipeBridge bridge)
        {
            PipeResponse response = bridge.Forward("GET", "/api/v1/runs", new List<KeyValuePair<string, string>>(), null, null);
            try
            {
                if (response.Status != 200) throw new IOException("The engine answered " + response.Status + " to the run list.");
                return Parse(new StreamReader(response.Body, Encoding.UTF8).ReadToEnd());
            }
            finally
            {
                response.Body.Dispose();
            }
        }

        internal static List<Dictionary<string, object>> Http(Uri endpoint)
        {
            var request = (HttpWebRequest)WebRequest.Create(new Uri(endpoint, "api/v1/runs"));
            request.Proxy = null;
            request.Timeout = 5000;
            request.ReadWriteTimeout = 5000;
            request.AllowAutoRedirect = false;
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
            {
                return Parse(reader.ReadToEnd());
            }
        }

        private static List<Dictionary<string, object>> Parse(string text)
        {
            var rows = new List<Dictionary<string, object>>();
            var document = new JavaScriptSerializer().DeserializeObject(text) as Dictionary<string, object>;
            var list = document != null && document.ContainsKey("runs") ? document["runs"] as object[] : null;
            if (list != null)
                foreach (object item in list)
                {
                    var row = item as Dictionary<string, object>;
                    if (row != null) rows.Add(row);
                }
            return rows;
        }
    }

    /// <summary>
    /// Notification text in the seven supported languages. The completion label comes from static/locales.
    /// The failure label is shared by the population workflow and saved records.
    /// Order of every row: zh-Hans, zh-Hant, en, fr, es, ca, eu-BI. An unknown locale gets English.
    /// </summary>
    internal static class NoticeText
    {
        private static readonly string[] Locales = { "zh-Hans", "zh-Hant", "en", "fr", "es", "ca", "eu-BI" };
        private static readonly string[] CompleteText =
        {
            "分析完成，结果表与图谱已就绪",
            "分析完成，結果表與圖譜已就緒",
            "Analysis complete; result tables and atlas are ready",
            "Analyse terminée ; tableaux et atlas disponibles",
            "Análisis completado; tabla y atlas disponibles",
            "Anàlisi completada; taula i atles disponibles",
            "Analisia amaituta; emaitza-taulak eta mapa prest dagoz"
        };
        private static readonly string[] FailedText =
        {
            "运行失败",
            "執行失敗",
            "Run failed",
            "Échec de l’exécution",
            "Ejecución fallida",
            "Exekuzioak huts egin du",
            "Ha fallat l’execució"
        };

        internal static string Locale()
        {
            return Program.DesktopLocale();
        }

        /// <summary>The outcome line for a finished run: outcome is "complete" or "failed".</summary>
        internal static string Outcome(string outcome, string locale)
        {
            string[] row = outcome == "complete" ? CompleteText : FailedText;
            int index = Array.IndexOf(Locales, locale);
            return row[index < 0 ? 2 : index];
        }
    }

    /// <summary>
    /// The attention behaviours for one window: taskbar progress, the sleep block, and one notice per finished run.
    /// Polls the run list on the UI thread; the request runs on a worker and its result is applied back on the UI thread.
    /// Events are kept (the last 200) for the self-test report.
    /// </summary>
    internal sealed class AttentionController
    {
        private const int MaxEvents = 200;
        private const int NoticeLifetimeMs = 20000;
        private readonly Form window;
        private readonly AttentionSettings settings;
        private readonly Func<Func<List<Dictionary<string, object>>>> reader;
        private readonly RunWatch watch = new RunWatch();
        private readonly TaskbarState taskbar = new TaskbarState();
        private readonly TrayNotice tray;
        private readonly System.Windows.Forms.Timer poll = new System.Windows.Forms.Timer();
        private readonly System.Windows.Forms.Timer hideNotice = new System.Windows.Forms.Timer();
        private readonly List<string> events = new List<string>();
        private bool started, polling, taskbarActive, submissionPending;
        private string taskbarMode = "";
        private int polls, failures, notices;
        private string lastError = "", lastNotice = "";
        private readonly string normalCaption;
        private string noticeCaption = "";

        /// <summary>Raised on the UI thread when the user clicks the notice.</summary>
        internal event Action NoticeClicked;

        /// <param name="reader">Called on the UI thread each poll; returns the read to run on a worker, or null while no engine is connected.</param>
        internal AttentionController(Form window, IntPtr icon, AttentionSettings settings, Func<Func<List<Dictionary<string, object>>>> reader)
        {
            this.window = window;
            normalCaption = window.Text;
            this.settings = settings;
            this.reader = reader;
            tray = new TrayNotice(window.Handle, icon);
            tray.Clicked += delegate
            {
                Log("notice clicked");
                var handler = NoticeClicked;
                if (handler != null) handler();
            };
            poll.Tick += OnTick;
            hideNotice.Interval = NoticeLifetimeMs;
            hideNotice.Tick += delegate {
                hideNotice.Stop();
                tray.Remove();
                if (noticeCaption.Length > 0 && window.Text == noticeCaption) window.Text = normalCaption;
                noticeCaption = "";
            };
        }

        internal void Start()
        {
            if (started) return;
            started = true;
            poll.Interval = settings.IdlePollSeconds * 1000;
            poll.Start();
            Log("started");
        }

        /// <summary>Window closing: stops polling and gives back the sleep block, the taskbar state and the tray icon.</summary>
        internal void Stop()
        {
            if (!started) return;
            started = false;
            poll.Stop();
            hideNotice.Stop();
            Reset();
            tray.Remove();
            Log("stopped");
        }

        /// <summary>No engine can run analyses now (it stopped): give back the sleep block and the taskbar state.</summary>
        internal void Reset()
        {
            if (SleepBlock.Held) { SleepBlock.Release(); Log("sleep released"); }
            if (taskbarActive)
            {
                taskbar.Show(window.Handle, false, null);
                taskbarActive = false;
                taskbarMode = "";
                Log("taskbar cleared");
            }
        }

        /// <summary>Handles the tray callback. True when the message was for the notice.</summary>
        internal bool HandleMessage(Message m)
        {
            return tray.Handle(m);
        }

        internal void RefreshAfterSubmission()
        {
            if (!started) return;
            if (polling) submissionPending = true;
            else OnTick(null, EventArgs.Empty);
        }

        private async void OnTick(object sender, EventArgs e)
        {
            if (polling || !started) return;
            Func<List<Dictionary<string, object>>> read = reader();
            if (read == null) return;
            polling = true;
            try
            {
                List<Dictionary<string, object>> rows = await PageBridge.Blocking(read);
                if (!started) return;
                polls++;
                Apply(rows);
            }
            catch (Exception ex)
            {
                // A failed poll keeps the last known state; the engine's own failure path reports the problem.
                failures++;
                lastError = ex.GetBaseException().Message;
            }
            finally
            {
                polling = false;
                if (submissionPending && started)
                {
                    submissionPending = false;
                    window.BeginInvoke(new Action(RefreshAfterSubmission));
                }
            }
        }

        private void Apply(List<Dictionary<string, object>> rows)
        {
            bool before = watch.AnyActive;
            List<KeyValuePair<string, string>> finished = watch.Update(rows);
            bool active = watch.AnyActive;
            if (active != before) Log(active ? "active" : "idle");
            if (settings.TaskbarProgress && (active || taskbarActive))
            {
                double? fraction = watch.Fraction;
                string mode = !active ? "" : fraction.HasValue ? "determinate" : "indeterminate";
                taskbar.Show(window.Handle, active, fraction);
                if (mode != taskbarMode)
                {
                    Log(active ? "taskbar " + mode : "taskbar cleared");
                    taskbarMode = mode;
                }
                taskbarActive = active;
            }
            if (settings.KeepAwake)
            {
                if (active && !SleepBlock.Held)
                {
                    SleepBlock.Hold();
                    Log("sleep held");
                }
                else if (!active && SleepBlock.Held)
                {
                    SleepBlock.Release();
                    Log("sleep released");
                }
            }
            foreach (KeyValuePair<string, string> run in finished) Notify(run);
            // Quick while a run is active (the taskbar and the sleep block follow it), slower while idle.
            int seconds = active ? settings.PollSeconds : settings.IdlePollSeconds;
            if (poll.Interval != seconds * 1000) poll.Interval = seconds * 1000;
        }

        private void Notify(KeyValuePair<string, string> run)
        {
            Log("finished " + run.Key + " " + run.Value);
            if (!settings.Notify) return;
            string text = NoticeText.Outcome(run.Value, NoticeText.Locale());
            if (tray.Show(run.Key, text))
            {
                Log("tray accepted notice");
            }
            else
            {
                if (window.IsDisposed || !window.IsHandleCreated) return;
                noticeCaption = normalCaption + " · " + text;
                window.Text = noticeCaption;
                Log("window caption updated");
            }
            notices++;
            lastNotice = run.Key + " | " + text;
            hideNotice.Stop();
            hideNotice.Start();
        }

        private void Log(string text)
        {
            if (events.Count >= MaxEvents) events.RemoveAt(0);
            events.Add(DateTime.UtcNow.ToString("HH:mm:ss.fff", CultureInfo.InvariantCulture) + " " + text);
        }

        /// <summary>The state for the self-test report: switches, poll counts, what is held, and the event log.</summary>
        internal Dictionary<string, object> Snapshot()
        {
            return new Dictionary<string, object>
            {
                {"taskbar_progress", settings.TaskbarProgress},
                {"keep_awake", settings.KeepAwake},
                {"notify", settings.Notify},
                {"poll_seconds", settings.PollSeconds},
                {"idle_poll_seconds", settings.IdlePollSeconds},
                {"fraction", watch.Fraction},
                {"taskbar_mode", taskbarMode},
                {"polls", polls},
                {"poll_failures", failures},
                {"last_error", lastError},
                {"any_active", watch.AnyActive},
                {"taskbar_active", taskbarActive},
                {"sleep_held", SleepBlock.Held},
                {"notices_shown", notices},
                {"last_notice", lastNotice},
                {"events", new List<string>(events)}
            };
        }
    }
}
