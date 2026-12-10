using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Oryvia.Desktop
{
    internal class DesktopWindow : WorkspaceFrame
    {
        private readonly CancellationTokenSource closing=new CancellationTokenSource();
        private readonly StartupSplash splash=new StartupSplash{Dock=DockStyle.Fill};
        private readonly Panel notice=new Panel();
        private readonly Label message=new Label();
        private readonly Button retry=new Button(), logs=new Button();
        private readonly string lastSession=Path.Combine(Program.Profile,"session.json");
        private readonly string zoomFile=Path.Combine(Program.Profile,"zoom.txt");
        // Pipe transport: set by Program.Transport; the HTTP transport leaves the pipe fields unused.
        private readonly BridgeTransport transport=Program.Transport;
        private PageBridge pageBridge;
        private Stopwatch startedClock;
        private Backend backend;
        private WebView2 view;
        private Uri endpoint;
        private bool connecting, activating;
        // SetLoaderDllFolderPath may run only before the first WebView2 environment in the process, so it is once per process.
        private static bool loaderConfigured;
        private string phase="starting";
        private int activations;
        private bool shellLoaded;
        // S4 start-up: one attempt per Connect. Retry cancels a running attempt and starts another. currentStep names what the
        // start is waiting for (splash text and stuck notice). pageReady completes when the page says it is ready.
        private CancellationTokenSource attemptSource;
        private bool restartRequested;
        private TaskCompletionSource<bool> pageReady;
        private string currentStep="";
        private readonly System.Windows.Forms.Timer stuckTimer=new System.Windows.Forms.Timer{Interval=20000};
        // A busy local process can miss a heartbeat during a long fit. Keep the current form while its process lives.
        private readonly System.Windows.Forms.Timer livenessTimer=new System.Windows.Forms.Timer{Interval=2000};
        private int livenessMisses;
        private bool livenessChecking;
        private readonly Button exportButton=new Button();
        private readonly Button browserButton=new Button{AutoSize=true,Visible=false};
        private static bool Chinese { get { return Program.Chinese; } }
        private static string TextFor(string zh,string en){return Chinese?zh:en;}
        private static readonly string StartingService=TextFor("正在启动本机分析服务…","Starting the local analysis service…");
        private static readonly string OpeningWorkspace=TextFor("正在打开工作区…","Opening the workspace…");
        private static readonly string WaitingForPage=TextFor("正在等待页面就绪…","Waiting for the page…");

        /// <summary>Raised once per start, when the page's first paint is reached. Milliseconds since Connect began.</summary>
        internal event Action<double> FirstPaint;
        internal bool PipeMode { get { return transport==BridgeTransport.Pipe; } }
        internal WebView2 View { get { return view; } }
        internal Backend Engine { get { return backend; } }
        internal Uri Endpoint { get { return endpoint; } }
        internal string PhaseName { get { return phase; } }
        internal PageBridge Pages { get { return pageBridge; } }
        internal string LastFailure { get { return message.Text; } }
        /// <summary>Self-test only: a fresh WebView2 profile per start. Null in normal use (the shared profile).</summary>
        internal string UserDataFolder;
        /// <summary>Milliseconds since Connect began, per start-up phase (engine answered, WebView2 begin and ready).</summary>
        internal readonly Dictionary<string,double> Timings = new Dictionary<string,double>();
        /// <summary>Self-test only: every response the page received for the app's origin, with its status.</summary>
        internal readonly List<KeyValuePair<string,int>> HostResponses = new List<KeyValuePair<string,int>>();
        /// <summary>Self-test only: page script injected before the first navigation. Null in normal use.</summary>
        internal string SelfTestScript;
        /// <summary>WP-44: taskbar progress, the sleep block and the finished-run notice. Created when the window first shows.</summary>
        private AttentionController attention;
        internal AttentionController Attention { get { return attention; } }
        /// <summary>Requests the shell refused (not the virtual host, or the local engine in HTTP mode). Self-test reads it.</summary>
        internal readonly List<string> BlockedRequests = new List<string>();
        private static string HostOf(string address)
        {
            Uri uri;
            if(!Uri.TryCreate(address,UriKind.Absolute,out uri))return null;
            if(uri.Scheme!="http"&&uri.Scheme!="https"&&uri.Scheme!="ws"&&uri.Scheme!="wss")return null;
            return uri.Host;
        }
        private string runtimeState = "not checked";
        private bool runtimeChecking;
        /// <summary>Pipe transport: the engine's start-up check after first paint (pending, checking, ok, error, timeout, unavailable).</summary>
        internal string RuntimeState { get { return runtimeState; } }

        internal DesktopWindow() : base(WindowRole.Main)
        {
#if TEST_COPY
            Text="ORYVIA 工作站 · 测试副本";
#else
            Text=TextFor("ORYVIA 工作站","ORYVIA Workstation");
#endif
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            Opacity=0;
            BackColor=StartupSplash.Forest;
            notice.BackColor=SystemInformation.HighContrast ? SystemColors.Window : Color.FromArgb(246,249,246);
            notice.Dock=DockStyle.Fill;notice.Visible=false;Controls.Add(notice);
            splash.StatusText=StartingService;Controls.Add(splash);
            var box=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=3,Padding=new Padding(28)};
            box.RowStyles.Add(new RowStyle(SizeType.Percent,37));box.RowStyles.Add(new RowStyle(SizeType.AutoSize));box.RowStyles.Add(new RowStyle(SizeType.Percent,63));
            notice.Controls.Add(box);
            message.AutoSize=true;message.MaximumSize=new Size(720,0);message.Anchor=AnchorStyles.Left;message.Font=new Font("Microsoft YaHei UI",11);box.Controls.Add(message,0,1);
            var actions=new FlowLayoutPanel{AutoSize=true,Anchor=AnchorStyles.Top|AnchorStyles.Left};
            retry.Text=TextFor("重试","Retry");logs.Text=TextFor("查看启动记录","View log");exportButton.Text=TextFor("导出诊断信息","Export diagnostics");retry.AutoSize=logs.AutoSize=exportButton.AutoSize=true;
            browserButton.Text=TextFor("在浏览器中打开","Open in browser");
            browserButton.Click+=async(s,e)=>await OpenLocalBrowser();
            actions.Controls.Add(browserButton);actions.Controls.Add(retry);actions.Controls.Add(logs);actions.Controls.Add(exportButton);box.Controls.Add(actions,0,2);
            retry.Click+=(s,e)=>RetryStart();logs.Click+=(s,e)=>OpenLogs();exportButton.Click+=(s,e)=>ExportDiagnostics();
            stuckTimer.Tick+=(s,e)=>{stuckTimer.Stop();ShowStuckNotice();};
            livenessTimer.Tick+=async(s,e)=>await CheckEngineAlive();
            // The splash and the notice need their own window handles: a lightweight control cannot be raised above the native
            // WebView2 window, which would cover it (S4 finding).
            Shown+=async(s,e)=>{StartAttention();await Connect();};FormClosing+=(s,e)=>{closing.Cancel();stuckTimer.Stop();livenessTimer.Stop();if(attention!=null)attention.Stop();Report("closed");if(PipeMode&&backend!=null)backend.StopEngine();};
        }
        protected override void OnShown(EventArgs e)
        {
            // Present the first finished frame before creating the embedded browser window.
            splash.Refresh();
            Update();
            Opacity=1;
            base.OnShown(e);
        }
        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            Program.SetProp(Handle,Program.MainWindowProperty,new IntPtr(1));
        }
        protected override void OnHandleDestroyed(EventArgs e)
        {
            Program.RemoveProp(Handle,Program.MainWindowProperty);
            base.OnHandleDestroyed(e);
        }
        protected override void WndProc(ref Message m)
        {
            if((uint)m.Msg==Program.ActivateMessage) {
                activations++;if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
                Show();Activate();Program.SetForegroundWindow(Handle);Report(phase);
                ActivateHome();
            }
            if(attention!=null&&attention.HandleMessage(m))return;
            base.WndProc(ref m);
        }
        private async void ActivateHome()
        {
            if(activating||connecting||phase=="connecting"||closing.IsCancellationRequested)return;
            activating=true;
            try {
                if(phase=="ready"||phase=="local_page") {
                    if(PipeMode) {
                        // The engine is a child of this window: it is alive, or Connect starts a new one.
                        if(backend!=null&&backend.EngineAlive&&endpoint!=null&&view!=null&&view.CoreWebView2!=null) {
                            var home=new Uri(endpoint,"#home");
                            if(!String.Equals(view.CoreWebView2.Source,home.AbsoluteUri,StringComparison.Ordinal))
                                view.CoreWebView2.Navigate(home.AbsoluteUri);
                            return;
                        }
                    } else {
                        var probe=new Backend();
                        Uri live=await Task.Run(()=>probe.Probe(),closing.Token);
                        if(closing.IsCancellationRequested)return;
                        if(live!=null&&live==endpoint&&probe.Instance==backend.Instance&&view!=null&&view.CoreWebView2!=null) {
                            var home=new Uri(live,"#home");
                            if(!String.Equals(view.CoreWebView2.Source,home.AbsoluteUri,StringComparison.Ordinal))
                                view.CoreWebView2.Navigate(home.AbsoluteUri);
                            return;
                        }
                    }
                }
                await Connect();
            } catch(OperationCanceledException){}catch(Exception ex) {
                if(!closing.IsCancellationRequested)ShowFailure("无法返回工作站首页。\n"+ex.GetBaseException().Message,"navigation_error");
            } finally {activating=false;}
        }
        private void Report(string state)
        {
            Stamp("report "+state);
            phase=state;
            try {
                var values=new Dictionary<string,object>{{"status",phase},{"pid",Process.GetCurrentProcess().Id},{"updated_utc",DateTime.UtcNow.ToString("o")},{"activation_messages",activations},{"workstation_shell_loaded",shellLoaded}};
                if(backend!=null){values["server_pid"]=backend.Pid;if(!PipeMode)values["port"]=backend.Port;}
                if(PipeMode)values["transport"]="pipe";
                if(state.EndsWith("_error",StringComparison.Ordinal))values["error"]=message.Text;
                if(view!=null&&!view.IsDisposed&&view.CoreWebView2!=null)values["zoom"]=view.ZoomFactor;
                string next=lastSession+".tmp";File.WriteAllText(next,new JavaScriptSerializer().Serialize(values));
                if(File.Exists(lastSession))File.Replace(next,lastSession,null);else File.Move(next,lastSession);
            }catch(IOException){}catch(UnauthorizedAccessException){}catch(InvalidOperationException){}catch(System.Runtime.InteropServices.COMException){}
        }
        // Retry: a start that is still running is cancelled and started again once it has stopped; otherwise a new start begins.
        private void RetryStart()
        {
            if(closing.IsCancellationRequested||IsDisposed)return;
            if(connecting) {
                restartRequested=true;
                var running=attemptSource;
                if(running!=null)running.Cancel();
                return;
            }
            var started=Connect();
        }
        private void SetStep(string text)
        {
            currentStep=text;
            splash.StatusText=text;
        }
        private async Task CheckEngineAlive()
        {
            var engine=backend;var address=endpoint;
            if(livenessChecking||PipeMode||engine==null||address==null||phase!="ready"||closing.IsCancellationRequested)return;
            livenessChecking=true;
            try {
                bool alive=await Task.Run(()=>engine.IsAlive(address));
                if(phase!="ready"||closing.IsCancellationRequested||backend!=engine)return;
                if(alive&&livenessMisses>=3)Stamp("local service answered again");
                livenessMisses=alive?0:livenessMisses+1;
                if(livenessMisses>=3) {
                    if(livenessMisses==3)Stamp("waiting for local service heartbeat");
                    if(!engine.WatchedProcessExited)return;
                    livenessTimer.Stop();
                    if(attention!=null)attention.Reset();
                    ShowFailure(TextFor("分析服务已停止。可点“重试”重新启动。","The analysis service stopped. Choose Retry to start it again."),"engine_error");
                }
            } finally {livenessChecking=false;}
        }
        // After 20 seconds without the page's ready message: the step it is waiting for, with Retry, View log and Export diagnostics.
        private void ShowStuckNotice()
        {
            if(phase!="connecting"||closing.IsCancellationRequested||IsDisposed)return;
            var signal=pageReady;
            if(signal==null||signal.Task.IsCompleted)return;
            message.Text=TextFor("仍在启动，已等待 20 秒。\n正在等待：","Still starting after 20 seconds.\nWaiting for: ")+currentStep+"\n"
                +TextFor("可以重试、查看启动记录，或导出诊断信息。","You can retry, view the startup log, or export diagnostics.");
            notice.Show();notice.BringToFront();retry.Focus();
        }
        // Start-up stamps: "HH:mm:ss.fff label" lines (UTC) in the profile's stamps.txt, reset at each start. The timing harness reads them.
        private static string StampsPath{get{return Path.Combine(Program.Profile,"stamps.txt");}}
        private void ResetStamps()
        {
            try{File.WriteAllText(StampsPath,"",Encoding.UTF8);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        private void Stamp(string label)
        {
            try{File.AppendAllText(StampsPath,DateTime.UtcNow.ToString("HH:mm:ss.fff",CultureInfo.InvariantCulture)+" "+label+"\r\n",Encoding.UTF8);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        private void ExportDiagnostics()
        {
            using(var dialog=new SaveFileDialog()) {
                dialog.Title=TextFor("导出诊断信息","Export diagnostics");
                dialog.Filter=TextFor("文本文件 (*.txt)|*.txt","Text files (*.txt)|*.txt");
                dialog.FileName="ORYVIA-diagnostics-"+DateTime.Now.ToString("yyyyMMdd-HHmmss",CultureInfo.InvariantCulture)+".txt";
                dialog.InitialDirectory=Environment.GetFolderPath(Environment.SpecialFolder.Desktop);
                if(dialog.ShowDialog(this)!=DialogResult.OK)return;
                try{File.WriteAllText(dialog.FileName,DiagnosticsText(),Encoding.UTF8);}
                catch(IOException){message.Text=TextFor("无法保存诊断信息，请换一个位置再试。","The diagnostics could not be saved. Try another folder.");}
                catch(UnauthorizedAccessException){message.Text=TextFor("无法保存诊断信息，请换一个位置再试。","The diagnostics could not be saved. Try another folder.");}
            }
        }
        private string DiagnosticsText()
        {
            var text=new StringBuilder();
            text.AppendLine("ORYVIA diagnostics "+DateTime.UtcNow.ToString("o",CultureInfo.InvariantCulture)+" (UTC)");
            text.AppendLine("phase: "+phase+"  step: "+currentStep);
            text.AppendLine("transport: "+(PipeMode?"pipe":"http")+"  browser profile: "+Program.BrowserProfile);
            text.AppendLine("notice: "+message.Text.Replace("\n"," / "));
            text.AppendLine();
            text.AppendLine("[stamps]");
            text.AppendLine(ReadOrNone(StampsPath));
            text.AppendLine("[timings ms]");
            foreach(var pair in Timings)text.AppendLine(pair.Key+": "+pair.Value.ToString("0.0",CultureInfo.InvariantCulture));
            text.AppendLine("[session]");
            text.AppendLine(ReadOrNone(lastSession));
            text.AppendLine("[newest startup log, last 200 lines]");
            text.AppendLine(LogTail(backend!=null?Path.Combine(backend.Root,"logs"):null,200));
            return text.ToString();
        }
        private static string ReadOrNone(string path)
        {
            try{return File.Exists(path)?File.ReadAllText(path,Encoding.UTF8):"(none)";}
            catch(IOException){return "(unreadable)";}catch(UnauthorizedAccessException){return "(unreadable)";}
        }
        private static string LogTail(string folder,int count)
        {
            try {
                if(folder==null||!Directory.Exists(folder))return "(none)";
                FileInfo newest=null;
                foreach(var file in new DirectoryInfo(folder).GetFiles("*.log"))
                    if(newest==null||file.LastWriteTimeUtc>newest.LastWriteTimeUtc)newest=file;
                if(newest==null)return "(none)";
                var lines=File.ReadAllLines(newest.FullName,Encoding.UTF8);
                var tail=new StringBuilder(newest.Name+"\r\n");
                for(int i=Math.Max(0,lines.Length-count);i<lines.Length;i++)tail.AppendLine(lines[i]);
                return tail.ToString();
            } catch(IOException){return "(unreadable)";}catch(UnauthorizedAccessException){return "(unreadable)";}
        }
        // View log: the newest startup log, in the user's default text viewer (Notepad when .log has no association). When no
        // log has been written, the notice says so.
        private void OpenLogs()
        {
            string folder=backend!=null?Path.Combine(backend.Root,"logs"):null;
            FileInfo newest=null;
            try {
                if(folder!=null&&Directory.Exists(folder))
                    foreach(var file in new DirectoryInfo(folder).GetFiles("*.log"))
                        if(newest==null||file.LastWriteTimeUtc>newest.LastWriteTimeUtc)newest=file;
            } catch(IOException){} catch(UnauthorizedAccessException){}
            if(newest==null) {
                message.Text=message.Text+"\n"+TextFor("还没有启动记录。请先重试启动。","No startup log has been written yet. Retry the start first.");
                notice.Show();notice.BringToFront();
                return;
            }
            try {
                Process.Start(new ProcessStartInfo{FileName=newest.FullName,UseShellExecute=true});
            } catch(System.ComponentModel.Win32Exception) {
                // No application is associated with .log: Notepad, which is in every Windows install, opens it as plain text.
                try {Process.Start(new ProcessStartInfo{FileName="notepad.exe",Arguments="\""+newest.FullName+"\"",UseShellExecute=false});}
                catch(System.ComponentModel.Win32Exception ex){message.Text=message.Text+"\n"+ex.Message;}
            }
        }
        private void ShowFailure(string info,string state)
        {
            browserButton.Visible=state=="browser_fallback";
            shellLoaded=false;
            stuckTimer.Stop();
            livenessTimer.Stop();
            splash.Hide();
            message.Text=info;
            notice.Show();notice.BringToFront();retry.Focus();
            Report(state);
        }
        private bool IsCurrent(WebView2 control)
        {
            return !closing.IsCancellationRequested && !IsDisposed && view==control && !control.IsDisposed;
        }
        private async Task<bool> WaitForHomePaint(WebView2 control,TaskCompletionSource<bool> signal)
        {
            // The page sends {type:'oryvia-ready'} at release (static/motion_lifecycle.js). A page without the message is
            // recognised by its boot cover coming off. No time limit here: after 20 seconds the stuck notice names the
            // step and offers Retry, and the splash stays in front until the page is ready.
            while(IsCurrent(control)&&phase=="connecting") {
                if(signal.Task.IsCompleted)return true;
                string covered=await control.CoreWebView2.ExecuteScriptAsync("document.documentElement.classList.contains('oryvia-boot')");
                if(!IsCurrent(control)||phase!="connecting")return false;
                if(covered!="true"||signal.Task.IsCompleted)return true;
                await Task.Delay(50,closing.Token);
            }
            return false;
        }
        private void RaiseFirstPaint()
        {
            var handler=FirstPaint;
            if(handler!=null&&startedClock!=null)handler(startedClock.Elapsed.TotalMilliseconds);
        }
        // The page's ready message, for the main window only (popup windows also send it; they are ignored here).
        private void OnPageReady(WebView2 control)
        {
            if(view!=control)return;
            var signal=pageReady;
            if(signal!=null&&signal.TrySetResult(true))Stamp("page ready message");
        }
        private static bool IsReadyMessage(CoreWebView2WebMessageReceivedEventArgs e)
        {
            try {
                string json=e.WebMessageAsJson;
                if(json==null||json.IndexOf("oryvia-ready",StringComparison.Ordinal)<0)return false;
                var value=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(json);
                object type;
                return value!=null&&value.TryGetValue("type",out type)&&"oryvia-ready".Equals(type as string,StringComparison.Ordinal);
            } catch(Exception){ return false; }
        }
        private void OnEngineExited(Backend stopped)
        {
            if(closing.IsCancellationRequested||IsDisposed)return;
            try {
                BeginInvoke(new MethodInvoker(delegate{
                    if(backend!=stopped)return;
                    if(attention!=null)attention.Reset();
                    if(!closing.IsCancellationRequested)ShowFailure(TextFor("分析服务已停止。可点“重试”重新启动。","The analysis service stopped. Choose Retry to start it again."),"engine_error");
                }));
            } catch(InvalidOperationException){}
        }
        // Creates the WebView2 environment, then initialises the view. Started before the engine answers (S4), so the two overlap.
        private async Task<CoreWebView2Environment> CreateBrowserView(WebView2 control)
        {
            if(!loaderConfigured){CoreWebView2Environment.SetLoaderDllFolderPath(Program.Support);loaderConfigured=true;}
            var options=Program.BrowserArguments==null?null:new CoreWebView2EnvironmentOptions(Program.BrowserArguments);
            var env=await CoreWebView2Environment.CreateAsync(null,UserDataFolder??Path.Combine(Program.Profile,"WebView2"),options);
            await control.EnsureCoreWebView2Async(env);
            Timings["webview2_ready_ms"]=startedClock.Elapsed.TotalMilliseconds;
            Stamp("webview2 ready");
            return env;
        }
        private async Task Connect()
        {
            if(connecting||closing.IsCancellationRequested)return;
            connecting=true;
            // One attempt. Retry cancels it (RetryStart); closing the window cancels it through the linked token.
            var source=new CancellationTokenSource();
            attemptSource=source;
            var token=CancellationTokenSource.CreateLinkedTokenSource(closing.Token,source.Token).Token;
            try {
                shellLoaded=false;
                browserButton.Hide();
                runtimeState="pending";
                notice.Hide();
                pageReady=new TaskCompletionSource<bool>();
                var signal=pageReady;
                ResetStamps();
                SetStep(StartingService);
                splash.Show();splash.BringToFront();Report("connecting");
                startedClock=Stopwatch.StartNew();
                Timings.Clear();
                stuckTimer.Stop();stuckTimer.Start();livenessTimer.Stop();
                bool reusePipe=PipeMode&&backend!=null&&backend.Bridge!=null&&backend.EngineAlive;
                if(!reusePipe)backend=new Backend();
                if(view!=null){view.Dispose();view=null;}
                Timings["webview2_begin_ms"]=startedClock.Elapsed.TotalMilliseconds;
                Stamp("webview2 begin");
                // The browser profile (Program.BrowserProfile): null arguments for "defaults", the offline switches for "offline".
                var current=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor,TabIndex=0};
                view=current;
                Controls.Add(view);
                splash.BringToFront();
                var viewReady=CreateBrowserView(current);
                // If the engine fails first, nobody awaits viewReady: observe its fault here so it is not left unobserved.
                var faultObserver=viewReady.ContinueWith(t=>{var seen=t.Exception;},TaskContinuationOptions.OnlyOnFaulted);
                // The engine starts while the environment and the view are created (S4).
                if(PipeMode) {
                    if(!reusePipe)endpoint=await Task.Run(()=>backend.ConnectPipe(token),token);
                    pageBridge=new PageBridge(backend.Bridge,this);
                    if(!reusePipe) {
                        var engine=backend;
                        engine.EngineExited+=delegate{OnEngineExited(engine);};
                    }
                } else {
                    endpoint=await Task.Run(()=>backend.Connect(token),token);
                    // The engine's exit shows the notice at once; only the window's current engine may raise it.
                    var engine=backend;
                    engine.EngineExited+=delegate{OnEngineExited(engine);};
                    engine.WatchProcess();
                }
                token.ThrowIfCancellationRequested();
                Timings["engine_answered_ms"]=startedClock.Elapsed.TotalMilliseconds;
                Stamp("engine answered");
                SetStep(OpeningWorkspace);
                var env=await viewReady;
                token.ThrowIfCancellationRequested();
                Configure(current,env);
                double z;
                if(File.Exists(zoomFile)&&double.TryParse(File.ReadAllText(zoomFile),NumberStyles.Float,CultureInfo.InvariantCulture,out z)&&z>=.25&&z<=5)view.ZoomFactor=z;
                view.ZoomFactorChanged+=(s,e)=>{
                    try{File.WriteAllText(zoomFile,view.ZoomFactor.ToString("R",CultureInfo.InvariantCulture));}catch(IOException){}catch(UnauthorizedAccessException){}
                    Report(phase);
                };
                var home=new Uri(endpoint,"#home");
                int homeRetries=0;
                current.CoreWebView2.NavigationCompleted+=async(s,e)=>{
                    if(!IsCurrent(current))return;
                    Stamp("nav-complete");
                    try {
                        if(e.WebErrorStatus==CoreWebView2WebErrorStatus.OperationCanceled)return;
                        int status=e.HttpStatusCode;
                        if(!e.IsSuccess || status>=400) {
                            bool temporary=status==408||status==429||status==502||status==503||status==504
                                ||(status==0&&(e.WebErrorStatus==CoreWebView2WebErrorStatus.CannotConnect
                                    ||e.WebErrorStatus==CoreWebView2WebErrorStatus.Disconnected
                                    ||e.WebErrorStatus==CoreWebView2WebErrorStatus.ConnectionAborted
                                    ||e.WebErrorStatus==CoreWebView2WebErrorStatus.ConnectionReset
                                    ||e.WebErrorStatus==CoreWebView2WebErrorStatus.Timeout
                                    ||e.WebErrorStatus==CoreWebView2WebErrorStatus.ServerUnreachable));
                            string reason=status>=400?"HTTP "+status:e.WebErrorStatus.ToString();
                            if(temporary && phase=="connecting" && homeRetries<4) {
                                int delay=250*(1<<homeRetries++);
                                Stamp("local homepage retry "+homeRetries+" ("+reason+")");
                                SetStep(TextFor("正在重新打开本机首页…","Reopening the local home page…"));
                                await Task.Delay(delay,token);
                                if(IsCurrent(current)&&phase=="connecting")current.CoreWebView2.Reload();
                                return;
                            }
                            ShowFailure(TextFor("本机页面未能打开","The local page could not open")+" ("+reason+"). "
                                +TextFor("请重试或查看启动记录。","Choose Retry or view the startup log."),"navigation_error");
                            return;
                        }
                        bool startup=phase=="connecting";
                        // Check the static shell without reading view contents, material identifiers or credentials.
                        string shell=await current.CoreWebView2.ExecuteScriptAsync("Boolean(document.getElementById('app') && document.getElementById('openNavigator'))");
                        if(!IsCurrent(current)||(startup&&phase!="connecting"))return;
                        shellLoaded=shell=="true";
                        if(!shellLoaded&&current.Source.AbsolutePath=="/"){ShowFailure("首页资源未能完整载入。请重新连接或查看启动记录。","shell_error");return;}
                        if(shellLoaded&&startup) {
                            if(!await WaitForHomePaint(current,signal))return;
                            RaiseFirstPaint();
                            Stamp("page ready");
                        }
                        stuckTimer.Stop();splash.Hide();notice.Hide();current.BringToFront();current.Focus();
                        if(shellLoaded)await current.CoreWebView2.ExecuteScriptAsync("if(document.activeElement && document.activeElement.matches('a.skip'))document.activeElement.blur()");
                        if(IsCurrent(current))Report(shellLoaded?"ready":"local_page");
                        if(IsCurrent(current)&&shellLoaded&&!PipeMode){livenessMisses=0;livenessTimer.Start();}
                        if(IsCurrent(current)&&shellLoaded)CheckRuntimeAfterPaint();
                    } catch(OperationCanceledException){}catch(Exception ex) {
                        if(IsCurrent(current))ShowFailure("本地页面未能加载。\n"+ex.GetBaseException().Message,"renderer_error");
                    }
                };
                current.CoreWebView2.ProcessFailed+=(s,e)=>{
                    if(!IsCurrent(current) || (e.ProcessFailedKind!=CoreWebView2ProcessFailedKind.BrowserProcessExited && e.ProcessFailedKind!=CoreWebView2ProcessFailedKind.RenderProcessExited))return;
                    ShowFailure("显示窗口已停止响应。可重新连接，后台分析会继续运行。","renderer_error");
                };
                if(SelfTestScript!=null)await current.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync(SelfTestScript);
                SetStep(WaitingForPage);
                Stamp("navigate");
                view.CoreWebView2.Navigate(home.AbsoluteUri);
            } catch(OperationCanceledException){}catch(Exception ex) {
                if(!closing.IsCancellationRequested){
                    bool serviceReady=backend!=null&&(PipeMode?backend.EngineAlive:backend.Pid>0);
                    var problem=ex as StartupProblem;
                    if(problem!=null){ShowFailure(problem.Message,"startup_error");return;}
                    if(serviceReady&&endpoint!=null) {
                        ShowFailure(TextFor(
                            "本机分析服务已就绪。桌面窗口无法打开。点“在浏览器中打开”即可通过本机访问工作站。要恢复独立窗口，请检查或修复 Microsoft Edge WebView2 Runtime，再点“重试”。",
                            "The local analysis service is ready. Choose Open in browser to use the workspace on this computer. To restore the desktop window, check or repair Microsoft Edge WebView2 Runtime, then choose Retry.")
                            +"\n\n"+ex.GetBaseException().Message,"browser_fallback");
                        return;
                    }
                    string heading=serviceReady
                        ?TextFor("分析服务已启动，无法打开工作区。请检查 Microsoft Edge WebView2 Runtime。","The analysis service is running. Check Microsoft Edge WebView2 Runtime to open the workspace.")
                        :TextFor("本机分析服务未能启动。请打开启动记录。","The local analysis service did not start. Open the startup logs for details.");
                    ShowFailure(heading+"\n"+ex.GetBaseException().Message,"startup_error");
                }
            } finally {
                connecting=false;
                if(restartRequested&&!closing.IsCancellationRequested){restartRequested=false;BeginInvoke(new MethodInvoker(RetryStart));}
            }
        }
        private void StartAttention()
        {
            if(attention!=null)return;
            attention=new AttentionController(this,Icon.Handle,AttentionSettings.Load(),RunReader);
            attention.NoticeClicked+=ShowResultsFromNotice;
            attention.Start();
        }
        // Called on the UI thread at each poll. Returns the read to run on a worker, or null while no engine has answered.
        private Func<List<Dictionary<string,object>>> RunReader()
        {
            var engine=backend;var address=endpoint;
            if(engine==null||phase=="connecting")return null;
            if(PipeMode) {
                if(!engine.EngineAlive||engine.Bridge==null)return null;
                var bridge=engine.Bridge;
                return ()=>RunFeed.Pipe(bridge);
            }
            if(address==null||engine.Pid<=0)return null;
            return ()=>RunFeed.Http(address);
        }
        // The notice's click brings the window forward and opens the results page. The page has no per-run address,
        // so the page is not moved to the finished run itself.
        private void ShowResultsFromNotice()
        {
            if(closing.IsCancellationRequested||IsDisposed)return;
            if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
            Show();Activate();Program.SetForegroundWindow(Handle);
            if(view!=null&&view.CoreWebView2!=null&&phase=="ready")view.CoreWebView2.ExecuteScriptAsync("if(typeof goto==='function')goto('results')");
        }
        // Pipe transport: the engine's start-up check runs after first paint. "ok" and "error" are verdicts. "not_checked" (the
        // probe did not finish) is not a problem: it waits for a quiet machine and is retried once. Only a completed check that
        // found something missing is shown, in the notice panel with Retry, as a start-up failure is on the HTTP path.
        private async void CheckRuntimeAfterPaint()
        {
            if(runtimeChecking||!PipeMode||backend==null||backend.Bridge==null)return;
            if(runtimeState=="ok"||runtimeState=="error")return;
            runtimeChecking=true;
            var bridge=backend.Bridge;
            try {
                runtimeState="checking";
                KeyValuePair<string,string> status=await WaitForRuntime(bridge,false);
                if(status.Key=="not_checked") {
                    runtimeState="not checked yet";
                    if(!await MachineLoad.WaitForQuiet(30,10,300,closing.Token))return;
                    status=await WaitForRuntime(bridge,true);
                }
                if(closing.IsCancellationRequested)return;
                if(status.Key=="ok") {runtimeState="ok";return;}
                if(status.Key=="error") {
                    runtimeState="error";
                    ShowFailure(TextFor("运行环境检查未通过。请查看启动记录。","The runtime check did not pass. Open the startup logs for details.")+"\n"+status.Value,"startup_error");
                    return;
                }
                runtimeState="not checked yet";
            } catch(OperationCanceledException){} catch(Exception){
                // The pipe failed: the engine's own failure path reports that; a failed read is not a runtime verdict.
                runtimeState="unavailable";
            } finally {runtimeChecking=false;}
        }
        // Polls the engine until its check has finished: ok, error or not_checked. The first request may ask for one retry.
        private async Task<KeyValuePair<string,string>> WaitForRuntime(PipeBridge bridge,bool retry)
        {
            KeyValuePair<string,string> status=new KeyValuePair<string,string>("pending","");
            for(int attempt=0;attempt<90&&!closing.IsCancellationRequested;attempt++) {
                bool ask=retry&&attempt==0;
                status=await PageBridge.Blocking(()=>RuntimeStatus(bridge,ask));
                if(status.Key=="ok"||status.Key=="error"||status.Key=="not_checked")return status;
                await Task.Delay(2000,closing.Token);
            }
            return status;
        }
        // One read of the engine's start-up state: ("pending" | "running" | "ok" | "error" | "not_checked", message).
        private static KeyValuePair<string,string> RuntimeStatus(PipeBridge bridge,bool retry)
        {
            PipeResponse response=bridge.Forward("GET",retry?"/__desktop/runtime?retry=1":"/__desktop/runtime",new List<KeyValuePair<string,string>>(),null,null);
            try {
                if(response.Status!=200)return new KeyValuePair<string,string>("pending","");
                var values=new JavaScriptSerializer().DeserializeObject(new StreamReader(response.Body,System.Text.Encoding.UTF8).ReadToEnd()) as Dictionary<string,object>;
                string state=values!=null&&values.ContainsKey("state")?values["state"] as string:null;
                string message=values!=null&&values.ContainsKey("message")?values["message"] as string:"";
                return new KeyValuePair<string,string>(state??"pending",message??"");
            } finally {response.Body.Dispose();}
        }
        private static bool OpenInBrowser(Uri address)
        {
            try{Process.Start(new ProcessStartInfo{FileName=address.AbsoluteUri,UseShellExecute=true});return true;}
            catch(System.ComponentModel.Win32Exception){return false;}catch(InvalidOperationException){return false;}
        }
        private async Task OpenLocalBrowser()
        {
            browserButton.Enabled=false;
            try {
                var local=new Backend();
                var address=await Task.Run(()=>local.Connect(closing.Token),closing.Token);
                if(!closing.IsCancellationRequested&&!OpenInBrowser(address))
                    message.Text=TextFor("请将此本机地址复制到浏览器：","Open this local address in your browser: ")+address.AbsoluteUri;
            } catch(OperationCanceledException){} catch(Exception ex) {
                if(!closing.IsCancellationRequested)message.Text=ex.GetBaseException().Message;
            } finally {if(!IsDisposed)browserButton.Enabled=true;}
        }
        private bool Internal(string address)
        {
            Uri target;return Uri.TryCreate(address,UriKind.Absolute,out target)&&endpoint!=null&&target.Scheme==endpoint.Scheme&&target.Host==endpoint.Host&&target.Port==endpoint.Port&&target.UserInfo=="";
        }
        private void External(string address)
        {
            Uri dest;if(!Uri.TryCreate(address,UriKind.Absolute,out dest)||!(dest.Scheme=="https"||dest.Scheme=="http"||dest.Scheme=="mailto"))return;
            try{Process.Start(new ProcessStartInfo{FileName=dest.AbsoluteUri,UseShellExecute=true});}catch(System.ComponentModel.Win32Exception){}
        }
        private void Configure(WebView2 control,CoreWebView2Environment env)
        {
            var core=control.CoreWebView2;
            // A short fit can start and finish between two idle polls. Query the actual queue when
            // the local service accepts a submission, in either transport and from any workspace window.
            core.WebResourceResponseReceived+=(s,e)=>{
                Uri target;
                if(attention!=null && e.Response.StatusCode==202 && e.Request.Method=="POST"
                        && Internal(e.Request.Uri) && Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out target)
                        && target.AbsolutePath=="/api/v1/runs") attention.RefreshAfterSubmission();
            };
            if(SelfTestScript!=null) {
                // Self-test only: observe the response status of every app request, in both transports, without intercepting it.
                // The HTTP transport has no filter of its own, so one is added for observation only.
                core.WebResourceResponseReceived+=(s,e)=>HostResponses.Add(new KeyValuePair<string,int>(e.Request.Uri,e.Response.StatusCode));
                if(!PipeMode)core.AddWebResourceRequestedFilter(endpoint.GetLeftPart(UriPartial.Authority)+"/*",CoreWebView2WebResourceContext.All);
            }
            core.Settings.IsZoomControlEnabled=true;core.Settings.AreHostObjectsAllowed=false;
            // Network adapters can be offline while both the local server and the pipe work.
            // Show the workstation's startup state instead of the browser's Internet error page.
            core.Settings.IsBuiltInErrorPageEnabled=false;
            // Offline profile: no autofill or password saving (the workstation has no accounts to fill).
            if(Program.BrowserArguments!=null){core.Settings.IsGeneralAutofillEnabled=false;core.Settings.IsPasswordAutosaveEnabled=false;}
            // Page messages: the ready message (oryvia-ready, sent at release) for the main window; in the pipe transport the
            // bridge messages (stream, abort, save), which are the only way the page talks to the shell there.
            core.Settings.IsWebMessageEnabled=true;core.Settings.IsStatusBarEnabled=false;
            core.WebMessageReceived+=(s,e)=>{
                if(IsReadyMessage(e)){OnPageReady(control);return;}
                Uri source;
                if(Uri.TryCreate(e.Source,UriKind.Absolute,out source) &&
                   (PipeMode ? source.Scheme=="https" && source.Host==PipeBridge.VirtualHost && source.Port==443 :
                    endpoint!=null && source.GetLeftPart(UriPartial.Authority)==endpoint.GetLeftPart(UriPartial.Authority)) &&
                   e.WebMessageAsJson.IndexOf("oryvia-locale",StringComparison.Ordinal)>=0) {
                    try {
                        var message=new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(e.WebMessageAsJson);
                        object type,locale;
                        if(message!=null && message.TryGetValue("type",out type) && "oryvia-locale".Equals(type) &&
                           message.TryGetValue("locale",out locale)) { Program.SaveDesktopLocale(locale as string);return; }
                    } catch(ArgumentException) { } catch(InvalidOperationException) { }
                }
                if(PipeMode&&pageBridge!=null)pageBridge.HandleMessage(core,e);
            };
            // Offline rule: every request the page makes passes here. The virtual host (pipe) or the local engine address (HTTP) is
            // served; any other http(s)/ws(s) request is refused in the shell and listed, so the window contacts nothing else.
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                string host=HostOf(e.Request.Uri);
                if(host==null)return; // data:, blob:, about: never leave the machine
                if(PipeMode&&pageBridge!=null&&host==PipeBridge.VirtualHost){pageBridge.ForwardRequest(e,env);return;}
                if(!PipeMode&&endpoint!=null&&host==endpoint.Host)return;
                if(BlockedRequests.Count<200)BlockedRequests.Add(e.Request.Uri);
                e.Response=env.CreateWebResourceResponse(new MemoryStream(),403,"Blocked by ORYVIA","Content-Type: text/plain\r\n");
            };
            core.NavigationStarting+=(s,e)=>{
                if(Internal(e.Uri)||e.Uri=="about:blank"||e.Uri.StartsWith("blob:"+endpoint.GetLeftPart(UriPartial.Authority)+"/",StringComparison.Ordinal))return;
                e.Cancel=true;if(e.IsUserInitiated)External(e.Uri);
            };
            core.NewWindowRequested+=async(s,e)=>{
                bool local=Internal(e.Uri)||e.Uri=="about:blank"||e.Uri.StartsWith("blob:"+endpoint.GetLeftPart(UriPartial.Authority)+"/",StringComparison.Ordinal);
                if(!local){e.Handled=true;if(e.IsUserInitiated)External(e.Uri);return;}
                var pause=e.GetDeferral();
                Form popup=null;
                try {
                    Uri address;
                    bool assistant=Internal(e.Uri) && Uri.TryCreate(e.Uri,UriKind.Absolute,out address) && address.AbsolutePath.TrimEnd('/')=="/assistant";
                    Form owner=control.FindForm() ?? this;
                    string initialTitle=assistant ? TextFor("研究助手 · ORYVIA","Research assistant · ORYVIA") : "ORYVIA";
                    popup=new WorkspaceFrame(assistant ? WindowRole.Assistant : WindowRole.Document){Text=initialTitle,Icon=Icon,Location=owner.Location};
                    var web=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor};popup.Controls.Add(web);
                    popup.ActiveControl=web;
                    popup.Show(owner);await web.EnsureCoreWebView2Async(env);
                    if(popup.IsDisposed){e.Handled=true;return;}
                    Configure(web,env);
                    web.CoreWebView2.DocumentTitleChanged+=(a,b)=>{
                        if(popup.IsDisposed)return;
                        string title=(web.CoreWebView2.DocumentTitle ?? "").Trim();
                        if(title.Length==0 || title=="about:blank"){popup.Text=initialTitle;return;}
                        popup.Text=title.IndexOf("ORYVIA",StringComparison.OrdinalIgnoreCase)>=0 ? title : title+" · ORYVIA";
                    };
                    e.NewWindow=web.CoreWebView2;e.Handled=true;
                }catch(Exception){e.Handled=true;if(popup!=null)popup.Dispose();}finally{pause.Complete();}
            };
        }
    }
}
