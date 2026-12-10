using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace Oryvia.Desktop
{
    /// <summary>A start-up problem the user can fix; its message is shown as written.</summary>
    internal class StartupProblem : Exception
    {
        internal StartupProblem(string message) : base(message) {}
    }

    internal class Backend
    {
        internal string Root;
        internal string Project;
        internal int Pid;
        internal int Port;
        internal string Instance;
        // Pipe transport only: the engine process (its stdin stays open for the life of the window) and the bridge client.
        internal PipeBridge Bridge;
        internal event Action EngineExited;
        private Process engine;
        private readonly object logLock = new object();
        private readonly string portFile=Path.Combine(Program.Profile,"last_port.txt");
        private readonly JavaScriptSerializer json=new JavaScriptSerializer();
        internal Backend()
        {
            string name=File.ReadAllText(Path.Combine(Program.Support,"backend.txt")).Trim();
            if(string.IsNullOrWhiteSpace(name)||name!=Path.GetFileName(name)||name=="."||name=="..")throw new IOException("工作站目录无效。");
            Root=Path.GetFullPath(Path.Combine(Program.Home,name));
            Project=Program.Hash(Root.ToLowerInvariant());
        }
        internal bool EngineAlive { get { return engine != null && !engine.HasExited; } }
        private static string Key(Dictionary<string,object> doc,string k)
        {object v;return doc!=null && doc.TryGetValue(k,out v)?Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture):"";}
        internal Uri Probe()
        {
            try {
                var registration=json.Deserialize<Dictionary<string,object>>(File.ReadAllText(Path.Combine(Root,"connection.json")));
                object idObj;Uri u;
                if(!registration.TryGetValue("identity",out idObj)||!Uri.TryCreate(Key(registration,"url"),UriKind.Absolute,out u)
                    ||u.Scheme!="http"||u.Host!="127.0.0.1"||u.UserInfo!=""||u.AbsolutePath!="/"||u.Query!=""||u.Fragment!="")return null;
                var saved=idObj as Dictionary<string,object>; string instance=Key(saved,"instance_id");
                int pid;
                if(Key(saved,"application")!="ORYVIA"||Key(saved,"project_id")!=Project||instance.Length!=32||!Int32.TryParse(Key(saved,"pid"),out pid)||pid<=0||Key(registration,"pid")!=Key(saved,"pid"))return null;
                var rq=(HttpWebRequest)WebRequest.Create(new Uri(u,"api/identity"));rq.Proxy=null;rq.Timeout=1200;rq.ReadWriteTimeout=1200;rq.AllowAutoRedirect=false;
                using(var response=(HttpWebResponse)rq.GetResponse())
                using(var stream=new StreamReader(response.GetResponseStream())) {
                    if(response.StatusCode!=HttpStatusCode.OK || response.ContentLength>8192)return null;
                    var text=new char[8193];int used=stream.ReadBlock(text,0,text.Length);
                    if(used>=text.Length)return null;
                    var live=json.Deserialize<Dictionary<string,object>>(new String(text,0,used));
                    if(Key(live,"application")!="ORYVIA"||Key(live,"project_id")!=Project||Key(live,"pid")!=Key(saved,"pid")||Key(live,"instance_id")!=instance)return null;
                }
                Pid=pid;Port=u.Port;Instance=instance;return u;
            }catch(IOException){}catch(WebException){}catch(ArgumentException){}catch(InvalidOperationException){}catch(UnauthorizedAccessException){}
            return null;
        }
        // HTTP transport (S4 follow-up): the engine's process is watched, and EngineExited is raised when it exits, within a
        // few milliseconds. A hung engine (process alive, no answer) is the identity check's case, not this one.
        private Process watched;
        internal bool WatchedProcessExited
        {
            get {
                try {return watched!=null&&watched.HasExited;}
                catch(InvalidOperationException){return false;}
                catch(System.ComponentModel.Win32Exception){return false;}
            }
        }
        internal void WatchProcess()
        {
            if(Pid<=0)return;
            try {
                watched=Process.GetProcessById(Pid);
                watched.EnableRaisingEvents=true;
                watched.Exited+=delegate{var handler=EngineExited;if(handler!=null)handler();};
                if(watched.HasExited){var handler=EngineExited;if(handler!=null)handler();}
            } catch(ArgumentException){} catch(InvalidOperationException){} catch(System.ComponentModel.Win32Exception){}
        }
        /// <summary>
        /// HTTP transport liveness (S4): one identity request to the engine this window started. False when it does not answer
        /// as the same instance (no answer in 2 seconds, another process, or a different pid or instance).
        /// </summary>
        internal bool IsAlive(Uri address)
        {
            try {
                var rq=(HttpWebRequest)WebRequest.Create(new Uri(address,"api/identity"));rq.Proxy=null;rq.Timeout=2000;rq.ReadWriteTimeout=2000;rq.AllowAutoRedirect=false;
                using(var response=(HttpWebResponse)rq.GetResponse())
                using(var stream=new StreamReader(response.GetResponseStream())) {
                    if(response.StatusCode!=HttpStatusCode.OK || response.ContentLength>8192)return false;
                    var text=new char[8193];int used=stream.ReadBlock(text,0,text.Length);
                    if(used>=text.Length)return false;
                    var live=json.Deserialize<Dictionary<string,object>>(new String(text,0,used));
                    return Key(live,"application")=="ORYVIA"&&Key(live,"pid")==Pid.ToString(System.Globalization.CultureInfo.InvariantCulture)&&Key(live,"instance_id")==Instance;
                }
            }catch(WebException){}catch(IOException){}catch(InvalidOperationException){}catch(ArgumentException){}
            return false;
        }
        /// <summary>Checks the two things a moved or partly extracted copy gets wrong.</summary>
        internal void Preflight()
        {
            string folder=Path.GetFileName(Root);
            if(!File.Exists(Path.Combine(Root,"bootstrap.py")))
                throw new StartupProblem(Program.Say(
                    "没有找到工作站文件夹 "+folder+"。\n请确认它和 ORYVIA.Workstation.exe 放在同一个文件夹里，并且压缩包已完整解压。",
                    "The workstation folder "+folder+" was not found.\nKeep it in the same folder as ORYVIA.Workstation.exe and extract the whole package."));
            string probe=Path.Combine(Root,".oryvia_write_check");
            try {File.WriteAllText(probe,"");File.Delete(probe);}
            catch(UnauthorizedAccessException){throw Unwritable();}
            catch(IOException){throw Unwritable();}
        }
        private StartupProblem Unwritable()
        {
            return new StartupProblem(Program.Say(
                "ORYVIA 需要在自己的文件夹里保存分析记录，但当前位置不能写入：\n"+Program.Home+"\n\n请把整个 ORYVIA 文件夹移到“文档”或“桌面”等位置（不要放在 Program Files、只读网盘或光盘里），再打开。",
                "ORYVIA keeps its analyses in its own folder, but this location is read-only:\n"+Program.Home+"\n\nMove the whole ORYVIA folder to Documents or Desktop (not Program Files, a read-only network drive or a disc) and open it again."));
        }
        internal Uri Connect(CancellationToken cancellation)
        {
            cancellation.ThrowIfCancellationRequested();
            Preflight();
            Uri u=Probe();if(u!=null)return RememberPort(u);
            var start=new ProcessStartInfo{WorkingDirectory=Root,UseShellExecute=false,CreateNoWindow=true};
            int preferredPort=0;
            try {
                int value;
                if(Int32.TryParse(File.ReadAllText(portFile),out value)&&value>=1024&&value<=65535)preferredPort=value;
            } catch(IOException){}catch(UnauthorizedAccessException){}
            string port=preferredPort.ToString(System.Globalization.CultureInfo.InvariantCulture);
            string runtime=Path.Combine(Root,@"runtime\python\python.exe");
            string script=Path.Combine(Root,"START_SOURCE.ps1");
            if(File.Exists(runtime)) {
                string entry=Path.Combine(Root,"isolated_entry.py");
                if(!File.Exists(entry))throw new FileNotFoundException("Missing workstation bootstrap.",entry);
                start.FileName=runtime;
                start.Arguments="-I -X utf8 \""+entry+"\" bootstrap.py --port "+port+" --no-browser";
            } else {
                if(!File.Exists(script))throw new FileNotFoundException("Missing workstation launcher.",script);
                start.FileName=Path.Combine(Environment.SystemDirectory,@"WindowsPowerShell\v1.0\powershell.exe");
                start.Arguments="-NoLogo -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File \""+script+"\" -Port "+port+" -NoBrowser";
            }
            ApplyThreadCount(start);
            using(var launcher=Process.Start(start)){
                var sw=Stopwatch.StartNew();
                while(sw.Elapsed.TotalMinutes<7) {
                    cancellation.ThrowIfCancellationRequested();
                    // S4: the engine is usable as soon as its connection file is written and its identity answers. The shell does
                    // not wait for the launcher process to exit (its own checks finish after the engine is up).
                    u=Probe();if(u!=null)return RememberPort(u);
                    if(launcher.HasExited) {
                        if(launcher.ExitCode!=0)throw new InvalidOperationException("工作站启动失败，退出码 "+launcher.ExitCode+"。请查看启动记录。");
                        // The launcher can exit between the probe above and this check: read the connection file once more.
                        u=Probe();if(u!=null)return RememberPort(u);
                        throw new InvalidOperationException("服务已返回，但工作站身份仍未核实。请查看启动记录后重试。");
                    }
                    cancellation.WaitHandle.WaitOne(250);
                }
            }
            throw new TimeoutException("本地服务尚未完成启动。请查看启动记录后重试。");
        }
        /// <summary>
        /// Pipe transport: starts desktop_bridge.py with the bundled runtime. The per-launch token goes on
        /// stdin only; the engine refuses pipe requests without it. Returns once the identity is verified.
        /// </summary>
        internal Uri ConnectPipe(CancellationToken cancellation)
        {
            cancellation.ThrowIfCancellationRequested();
            Preflight();
            string runtime=Path.Combine(Root,@"runtime\python\python.exe");
            if(!File.Exists(runtime))
                throw new StartupProblem(Program.Say(
                    "管道模式需要工作站附带的 Python 运行库（runtime\\python）。请改用默认的 http 模式，或解压完整的工作站文件夹。",
                    "The pipe transport needs the bundled Python runtime (runtime\\python). Use the default http transport, or extract the complete workstation folder."));
            string entry=Path.Combine(Root,"isolated_entry.py");
            if(!File.Exists(entry)||!File.Exists(Path.Combine(Root,"desktop_bridge.py")))
                throw new FileNotFoundException("The pipe engine is missing from the workstation folder.",Path.Combine(Root,"desktop_bridge.py"));
            string pipeName="oryvia-"+Guid.NewGuid().ToString("N");
            string token=NewToken();
            // -B: no bytecode is written into the bundled runtime.
            var start=new ProcessStartInfo(runtime,"-I -B -X utf8 \""+entry+"\" desktop_bridge.py --pipe-name "+pipeName+" --token-stdin");
            start.WorkingDirectory=Root;
            start.UseShellExecute=false;
            start.CreateNoWindow=true;
            start.RedirectStandardInput=true;
            start.RedirectStandardOutput=true;
            start.RedirectStandardError=true;
            start.StandardOutputEncoding=Encoding.UTF8;
            start.StandardErrorEncoding=Encoding.UTF8;
            ApplyThreadCount(start);
            string logs=Path.Combine(Root,"logs");
            Directory.CreateDirectory(logs);
            string readyLine=null;
            var ready=new ManualResetEvent(false);
            var process=new Process();
            process.StartInfo=start;
            process.EnableRaisingEvents=true;
            process.OutputDataReceived+=delegate(object sender,DataReceivedEventArgs e){
                if(e.Data==null)return;
                if(e.Data.StartsWith("BRIDGE_READY",StringComparison.Ordinal)){readyLine=e.Data;ready.Set();}
                else AppendLog(logs,"desktop_bridge.log","out: "+e.Data);
            };
            process.ErrorDataReceived+=delegate(object sender,DataReceivedEventArgs e){
                if(e.Data!=null)AppendLog(logs,"desktop_bridge.log","err: "+e.Data);
            };
            process.Exited+=delegate{
                var handler=EngineExited;
                if(handler!=null)handler();
            };
            process.Start();
            engine=process;
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();
            // Token: one line of UTF-8 without a byte-order mark. Stdin stays open until the window closes.
            byte[] tokenLine=new UTF8Encoding(false).GetBytes(token+"\n");
            process.StandardInput.BaseStream.Write(tokenLine,0,tokenLine.Length);
            process.StandardInput.BaseStream.Flush();
            var sw=Stopwatch.StartNew();
            while(!ready.WaitOne(250)) {
                cancellation.ThrowIfCancellationRequested();
                if(process.HasExited)throw new InvalidOperationException(Program.Say("分析服务启动失败，退出码 ","The analysis service stopped during start-up, exit code ")+process.ExitCode+Program.Say("。请查看 logs\\desktop_bridge.log。",". See logs\\desktop_bridge.log."));
                if(sw.Elapsed.TotalSeconds>120)throw new TimeoutException(Program.Say("分析服务尚未就绪。请查看 logs\\desktop_bridge.log。","The analysis service is not ready yet. See logs\\desktop_bridge.log."));
            }
            var bridge=new PipeBridge(pipeName,token);
            var identity=bridge.Identity();
            if(identity==null||Key(identity,"application")!="ORYVIA"||Key(identity,"pid")!=process.Id.ToString(System.Globalization.CultureInfo.InvariantCulture))
                throw new InvalidOperationException(Program.Say("服务已返回，但工作站身份无法核实。","The service answered, but its identity could not be verified."));
            Pid=process.Id;
            Port=0;
            Instance=Key(identity,"instance_id");
            Bridge=bridge;
            return new Uri(PipeBridge.Origin+"/");
        }
        /// <summary>Closes the engine's stdin; it stops on end of input. Kills it if it does not stop.</summary>
        internal void StopEngine()
        {
            try {
                if(engine==null||engine.HasExited)return;
                engine.StandardInput.Close();
                if(!engine.WaitForExit(5000))engine.Kill();
            } catch(InvalidOperationException){}catch(IOException){}catch(System.ComponentModel.Win32Exception){}
        }
        // The thread-count environment, as before: the engine's BLAS/OMP settings follow ORYVIA_CPU_THREADS.
        private static void ApplyThreadCount(ProcessStartInfo start)
        {
            string requested=start.EnvironmentVariables["ORYVIA_CPU_THREADS"];
            int available=Environment.ProcessorCount;
            int threads;
            if(String.IsNullOrEmpty(requested))threads=Math.Min(4,Math.Max(1,available-1));
            else if(String.Equals(requested,"max",StringComparison.OrdinalIgnoreCase))threads=available;
            else if(Int32.TryParse(requested,out threads)&&threads>0)threads=Math.Min(threads,available);
            else throw new ArgumentException("ORYVIA_CPU_THREADS must be max or a positive integer.");
            foreach(string key in new[]{"OPENBLAS_NUM_THREADS","MKL_NUM_THREADS","OMP_NUM_THREADS"})
                if(!String.IsNullOrEmpty(requested)||String.IsNullOrWhiteSpace(start.EnvironmentVariables[key]))
                    start.EnvironmentVariables[key]=threads.ToString(System.Globalization.CultureInfo.InvariantCulture);
            if(string.IsNullOrEmpty(start.EnvironmentVariables["ORYVIA_PREFER_GPU"]))start.EnvironmentVariables["ORYVIA_PREFER_GPU"]="1";
        }
        private static string NewToken()
        {
            var bytes=new byte[32];
            using(var random=RandomNumberGenerator.Create())random.GetBytes(bytes);
            return Convert.ToBase64String(bytes).Replace('+','-').Replace('/','_').TrimEnd('=');
        }
        private void AppendLog(string folder,string name,string line)
        {
            try {
                lock(logLock)File.AppendAllText(Path.Combine(folder,name),DateTime.Now.ToString("HH:mm:ss",System.Globalization.CultureInfo.InvariantCulture)+" "+line+Environment.NewLine,Encoding.UTF8);
            } catch(IOException){}catch(UnauthorizedAccessException){}
        }
        private Uri RememberPort(Uri address)
        {
            try {File.WriteAllText(portFile,address.Port.ToString(System.Globalization.CultureInfo.InvariantCulture));}
            catch(IOException){}catch(UnauthorizedAccessException){}
            return address;
        }
    }
}
