using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace Oryvia.Desktop
{
    /// <summary>How the window reaches the engine: a local HTTP server (default) or the named-pipe bridge.</summary>
    internal enum BridgeTransport { Http, Pipe }

    internal static class Program
    {
        internal static readonly string Home = Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory);
        internal static readonly string Support = Path.Combine(Home, "ORYVIA_Desktop");
        internal static readonly string InstallKey = Hash(Home.TrimEnd('\\').ToLowerInvariant());
        // Per-install data folder. Tests and measurements set it with --profile-root, so nothing is written under LocalAppData.
        internal static string Profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ORYVIA", "Desktop", InstallKey.Substring(0,16));
        internal static readonly uint ActivateMessage = RegisterWindowMessage("ORYVIA.Workstation.Activate." + InstallKey);
        internal static readonly string MainWindowProperty = "ORYVIA.Workstation.Main." + InstallKey;
        internal static bool Chinese { get { return DesktopLocale().StartsWith("zh-", StringComparison.Ordinal); } }
        private static bool KnownLocale(string value)
        {
            return value == "en" || value == "zh-Hans" || value == "zh-Hant" || value == "fr"
                || value == "es" || value == "ca" || value == "eu-BI";
        }
        internal static string DesktopLocale()
        {
            try {
                string saved = File.ReadAllText(Path.Combine(Profile, "locale.txt")).Trim();
                if (KnownLocale(saved)) return saved;
            } catch (IOException) { } catch (UnauthorizedAccessException) { }
            return "en";
        }
        internal static void SaveDesktopLocale(string value)
        {
            if (!KnownLocale(value) || DesktopLocale() == value) return;
            try {
                Directory.CreateDirectory(Profile);
                File.WriteAllText(Path.Combine(Profile, "locale.txt"), value);
            } catch (IOException) { } catch (UnauthorizedAccessException) { }
        }
        internal static string Say(string zh, string en) { return Chinese ? zh : en; }
        internal static string Hash(string value)
        {
            using (var hash = SHA256.Create()) return BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(value))).Replace("-","").ToLowerInvariant();
        }
        /// <summary>Set once at start-up from --transport, then ORYVIA_Desktop\transport.txt, else http.</summary>
        internal static BridgeTransport Transport = BridgeTransport.Http;
        /// <summary>Set by --self-test &lt;folder&gt;: runs the acceptance checks instead of the workstation window.</summary>
        internal static string SelfTestFolder;
        /// <summary>Self-test only: one pipe start with every check (a few minutes), for diagnosis.</summary>
        internal static bool SelfTestQuick;
        /// <summary>True when --profile-root was given; otherwise the self-test uses a temporary root and removes it at the end.</summary>
        internal static bool ProfileRootGiven;
#if TEST_COPY
        /// <summary>
        /// --test-copy (test configuration only, compiled with /define:TEST_COPY): the window title carries the localized test-copy label, the window
        /// is placed off the visible screen, shown without taking focus, and has no taskbar button. The release build has no such
        /// switch: the code is not compiled in, and build.ps1 checks that the release executable does not contain it.
        /// </summary>
        internal static bool TestCopy;
#else
        internal const bool TestCopy = false;
#endif
        /// <summary>Self-test only: N pipe starts in one process with no page checks (start-up timing, the outlier).</summary>
        internal static int SelfTestStarts;
        /// <summary>Self-test only: seconds each start stays open after its checks, with the listener sampler running.</summary>
        internal static int SelfTestHold;
        /// <summary>
        /// The browser profile: one setting with two values. "offline" (the default, chosen by the user): the switches
        /// below, with reputation checking (Safe Browsing) off, and autofill and password saving off. The embedded window
        /// loads only the application's own host and never navigates to an outside page: the request rule refuses every
        /// other request, and external links open in the system browser, which keeps its own protection. "defaults": the
        /// browser as it ships, with reputation checking on and no offline switches. The request rule applies in both.
        /// </summary>
        internal const string OfflineBrowserArguments = "--disable-background-networking --disable-component-update --disable-domain-reliability --disable-client-side-phishing-detection --disable-sync --metrics-recording-only --disable-features=MediaRouter,DialMediaRouteProvider,CastMediaRouteProvider,OptimizationHints,SafeBrowsing,Translate,AutofillServerCommunication,ComponentUpdater";
        internal static string BrowserProfile = "offline";
        /// <summary>Self-test only: true when --browser-profile was passed; the self-test then reports the chosen value rather than the default.</summary>
        internal static bool BrowserProfileGiven;
        // The arguments for the chosen profile; null for "defaults".
        internal static string BrowserArguments { get { return BrowserProfile == "offline" ? OfflineBrowserArguments : null; } }
        [DllImport("user32.dll", CharSet=CharSet.Unicode)] private static extern uint RegisterWindowMessage(string name);
        [DllImport("user32.dll")] private static extern bool PostMessage(IntPtr hwnd, uint msg, IntPtr w, IntPtr l);
        private delegate bool VisitWindow(IntPtr window,IntPtr parameter);
        [DllImport("user32.dll")] private static extern bool EnumWindows(VisitWindow visit,IntPtr parameter);
        [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window,out int processId);
        [DllImport("user32.dll",CharSet=CharSet.Unicode)] internal static extern bool SetProp(IntPtr window,string key,IntPtr value);
        [DllImport("user32.dll",CharSet=CharSet.Unicode)] internal static extern IntPtr RemoveProp(IntPtr window,string key);
        [DllImport("user32.dll",CharSet=CharSet.Unicode)] private static extern IntPtr GetProp(IntPtr window,string key);
        [DllImport("user32.dll")] internal static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] private static extern bool AllowSetForegroundWindow(int pid);
        [DllImport("shell32.dll", CharSet=CharSet.Unicode)] private static extern int SetCurrentProcessExplicitAppUserModelID(string id);
        internal static void ActivateExisting()
        {
            // A second launch during initialization can arrive before the first form has a handle.
            int self=Process.GetCurrentProcess().Id;
            for (int i=0;i<24;i++) {
                bool sent=false;
                EnumWindows(delegate(IntPtr window,IntPtr parameter){
                    if(GetProp(window,MainWindowProperty)==IntPtr.Zero)return true;
                    int pid;GetWindowThreadProcessId(window,out pid);
                    if(pid==self)return true;
                    try {
                        using(var candidate=Process.GetProcessById(pid)){
                            if(!String.Equals(candidate.MainModule.FileName,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))return true;
                            AllowSetForegroundWindow(pid);
                            sent=PostMessage(window,ActivateMessage,IntPtr.Zero,IntPtr.Zero);
                        }
                    }catch(ArgumentException){}catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
                    return !sent;
                },IntPtr.Zero);
                if(sent)return;
                Thread.Sleep(90);
            }
        }
        // "--transport http|pipe" and "--self-test <folder>"; anything else is ignored, as before.
        private static bool ParseArguments(string[] args, out string transportArgument, out string error)
        {
            transportArgument = null; error = null;
            for (int i = 0; i < args.Length; i++) {
                if (args[i] == "--transport" && i + 1 < args.Length) transportArgument = args[++i];
                else if (args[i] == "--self-test" && i + 1 < args.Length) SelfTestFolder = args[++i];
                else if (args[i] == "--self-test-quick") SelfTestQuick = true;
#if TEST_COPY
                else if (args[i] == "--test-copy") TestCopy = true;
#endif
                else if (args[i] == "--profile-root" && i + 1 < args.Length)
                {
                    Profile = Path.GetFullPath(args[++i]);
                    ProfileRootGiven = true;
                }
                else if (args[i] == "--self-test-starts" && i + 1 < args.Length) SelfTestStarts = int.Parse(args[++i], System.Globalization.CultureInfo.InvariantCulture);
                else if (args[i] == "--self-test-hold" && i + 1 < args.Length) SelfTestHold = int.Parse(args[++i], System.Globalization.CultureInfo.InvariantCulture);
                else if (args[i] == "--browser-profile" && i + 1 < args.Length)
                {
                    BrowserProfile = args[++i] == "defaults" ? "defaults" : "offline";
                    BrowserProfileGiven = true;
                }
            }
            if (transportArgument != null && transportArgument != "http" && transportArgument != "pipe") {
                error = "Use --transport http or --transport pipe.";
                return false;
            }
            return true;
        }
        // The line in ORYVIA_Desktop\transport.txt; absent or empty means http.
        private static string TransportFromFile()
        {
            string file = Path.Combine(Support, "transport.txt");
            if (!File.Exists(file)) return null;
            foreach (string line in File.ReadAllLines(file, Encoding.UTF8)) {
                string value = line.Trim();
                if (value.Length > 0) return value;
            }
            return null;
        }
        [STAThread] private static int Main(string[] args)
        {
            // Self-test experiment only (0 = unchanged): raise the worker pool's minimum to see whether starved workers delay I/O completions.
            for (int i = 0; i + 1 < args.Length; i++)
                if (args[i] == "--min-threads")
                {
                    int workers = int.Parse(args[i + 1], System.Globalization.CultureInfo.InvariantCulture);
                    int minWorkers, minIo;
                    System.Threading.ThreadPool.GetMinThreads(out minWorkers, out minIo);
                    if (workers > 0) System.Threading.ThreadPool.SetMinThreads(workers, minIo);
                }
            bool first;
            using (var mutex=new Mutex(true, @"Local\ORYVIA.Workstation." + InstallKey, out first))
            {
                if (!first) { ActivateExisting(); return 0; }
                // Opened from inside a zip, or the exe was copied on its own: its folders are not beside it.
                if (!File.Exists(Path.Combine(Support, "backend.txt")) || !File.Exists(Path.Combine(Support, "Microsoft.Web.WebView2.WinForms.dll"))) {
                    MessageBox.Show(Say(
                        "没有找到 ORYVIA 的程序文件。\n\n如果是在压缩包里直接双击打开的，请先把压缩包完整解压（右键 → 全部解压缩），再打开解压后文件夹里的 ORYVIA.Workstation.exe。\n\n不要单独复制这个 exe：它需要旁边的 ORYVIA_Desktop 文件夹和工作站文件夹。",
                        "ORYVIA's program files were not found.\n\nIf you opened it from inside a zip file, extract the whole zip first (right-click, Extract All), then open ORYVIA.Workstation.exe in the extracted folder.\n\nDo not copy the exe on its own: it needs the ORYVIA_Desktop folder and the workstation folder beside it."),
                        "ORYVIA", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return 2;
                }
                string transportArgument, error;
                if (!ParseArguments(args, out transportArgument, out error)) {
                    MessageBox.Show(error, "ORYVIA", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return 2;
                }
                string configured = transportArgument ?? TransportFromFile() ?? "http";
                if (configured != "http" && configured != "pipe") {
                    MessageBox.Show(Say("ORYVIA_Desktop\\transport.txt 只能是 http 或 pipe。", "ORYVIA_Desktop\\transport.txt must say http or pipe."), "ORYVIA", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return 2;
                }
                Transport = configured == "pipe" ? BridgeTransport.Pipe : BridgeTransport.Http;
                try {
                    Directory.CreateDirectory(Profile);
                    AppDomain.CurrentDomain.AssemblyResolve += (sender, args2) => {
                        string n=new System.Reflection.AssemblyName(args2.Name).Name;
                        if(n!="Microsoft.Web.WebView2.WinForms" && n!="Microsoft.Web.WebView2.Core")return null;
                        string f=Path.Combine(Support,n+".dll");return File.Exists(f)?System.Reflection.Assembly.LoadFrom(f):null;
                    };
                    SetCurrentProcessExplicitAppUserModelID("ORYVIA.Workstation."+InstallKey.Substring(0,16));
                    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
                    StartUi(); return 0;
                } catch(Exception ex) {
                    MessageBox.Show(Say("ORYVIA 无法打开桌面窗口。","ORYVIA could not open the desktop window.")+"\n"+ex.GetBaseException().Message,
                        Say("ORYVIA 工作站","ORYVIA Workstation"),MessageBoxButtons.OK,MessageBoxIcon.Error);
                    return 1;
                } finally { mutex.ReleaseMutex(); }
            }
        }
        [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
        private static void StartUi()
        {
            if (SelfTestFolder != null) Application.Run(new SelfTestContext(SelfTestFolder));
            else Application.Run(new DesktopWindow());
        }
    }
}
