// Build with the host's per-monitor manifest. Run on a noninteractive acceptance desktop.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using System.Web.Script.Serialization;

internal static class FrameReview
{
    [DllImport("kernel32.dll")] private static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] private static extern IntPtr GetThreadDesktop(uint thread);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool GetUserObjectInformation(IntPtr handle, int index, StringBuilder value, int size, out int needed);
    [DllImport("user32.dll")] private static extern uint GetDpiForWindow(IntPtr window);
    [DllImport("user32.dll")] private static extern bool PrintWindow(IntPtr window, IntPtr device, uint flags);
    [DllImport("user32.dll")] private static extern IntPtr SendMessage(IntPtr window, int message, IntPtr wparam, IntPtr lparam);
    [DllImport("dwmapi.dll")] private static extern int DwmGetWindowAttribute(IntPtr window, int attribute, out int value, int size);
    private static void Pump()
    {
        for (int i = 0; i < 10; ++i) { Application.DoEvents(); Thread.Sleep(20); }
    }

    private static int Attribute(Form form, int attribute)
    {
        int value;
        if (DwmGetWindowAttribute(form.Handle, attribute, out value, sizeof(int)) != 0) return Int32.MinValue;
        return value;
    }

    private static int Hit(Form form, int x, int y)
    {
        return SendMessage(form.Handle, 0x0084, IntPtr.Zero,
            new IntPtr((x & 65535) | ((y & 65535) << 16))).ToInt32();
    }

    private static string Capture(Form form, string name, string output)
    {
        using (var picture = new Bitmap(form.Width, form.Height)) {
            using (var graphics = Graphics.FromImage(picture)) {
                IntPtr dc = graphics.GetHdc();
                try { if (!PrintWindow(form.Handle, dc, 2)) throw new InvalidOperationException("PrintWindow failed."); }
                finally { graphics.ReleaseHdc(dc); }
            }
            picture.Save(Path.Combine(output, name + ".png"), ImageFormat.Png);
            int y = Math.Max(3, (int)GetDpiForWindow(form.Handle) / 8);
            return ColorTranslator.ToHtml(picture.GetPixel(picture.Width / 2, y));
        }
    }

    private static double Luminance(Color color)
    {
        Func<byte, double> linear = delegate(byte value) {
            double c = value / 255.0;
            return c <= .04045 ? c / 12.92 : Math.Pow((c + .055) / 1.055, 2.4);
        };
        return .2126 * linear(color.R) + .7152 * linear(color.G) + .0722 * linear(color.B);
    }

    private static Dictionary<string, object> CheckPalettes(Type frame, Type role)
    {
        var contrast = new Dictionary<string, object>();
        var palette = frame.GetMethod("ColorsFor", BindingFlags.Static | BindingFlags.NonPublic);
        if (palette == null) return contrast; // The archived baseline predates role-specific colours.
        foreach (object value in Enum.GetValues(role)) foreach (bool dark in new bool[] {false, true}) foreach (bool active in new bool[] {false, true}) {
            object colors = palette.Invoke(null, new object[] {value, dark, active});
            var flags = BindingFlags.Instance | BindingFlags.NonPublic;
            double caption = Luminance((Color)colors.GetType().GetField("Caption", flags).GetValue(colors));
            double ink = Luminance((Color)colors.GetType().GetField("Ink", flags).GetValue(colors));
            double ratio = (Math.Max(ink, caption) + .05) / (Math.Min(ink, caption) + .05);
            if (ratio < 4.5) throw new InvalidOperationException("Insufficient caption contrast: " + ratio);
            contrast[value + "_" + (dark ? "dark" : "light") + "_" + (active ? "active" : "inactive")] = Math.Round(ratio, 3);
        }
        return contrast;
    }

    private static Dictionary<string, object> Inspect(Form form, string name, string output)
    {
        form.Activate();
        Pump();
        int title = Hit(form, form.Left + form.Width / 2, form.Top + (int)(15 * GetDpiForWindow(form.Handle) / 96.0));
        int sizing = Hit(form, form.Right - 2, form.Bottom - 2);
        if (title != 2 || sizing != 17) throw new InvalidOperationException("Native drag or resize target was lost: " + name + " " + title + "/" + sizing);
        if (form.FormBorderStyle != FormBorderStyle.Sizable || !form.MaximizeBox || !form.MinimizeBox) throw new InvalidOperationException("Native system menu was lost.");
        string color = Capture(form, name, output);
        return new Dictionary<string, object> {{"sampled_caption_srgb", color},
            {"corners", Attribute(form, 33)}, {"dpi", GetDpiForWindow(form.Handle)}, {"title_hit", title}, {"resize_hit", sizing},
            {"width", form.Width}, {"height", form.Height}, {"divider", form.Padding.Top}};
    }

    [STAThread]
    private static int Main(string[] args)
    {
        var desktop = new StringBuilder(256);
        int bytes;
        if (!GetUserObjectInformation(GetThreadDesktop(GetCurrentThreadId()), 2, desktop, desktop.Capacity * 2, out bytes)
            || !desktop.ToString().StartsWith("ORYVIA-acceptance-", StringComparison.Ordinal)) {
            Console.Error.WriteLine("An isolated ORYVIA acceptance desktop is required."); return 2;
        }
        try {
            Directory.CreateDirectory(args[1]);
            Application.EnableVisualStyles();
            var compiled = Assembly.LoadFrom(Path.GetFullPath(args[0]));
            var frame = compiled.GetType("Oryvia.Desktop.WorkspaceFrame", true);
            var role = compiled.GetType("Oryvia.Desktop.WindowRole", true);
            Func<string, Form> create = delegate(string name) {
                var form = (Form)Activator.CreateInstance(frame, BindingFlags.NonPublic | BindingFlags.Instance, null, new object[] {Enum.Parse(role, name)}, null);
                form.Text = name == "Main" ? "ORYVIA Workstation" : name == "Assistant" ? "Research assistant · ORYVIA" : "Results · ORYVIA";
                form.Icon = Icon.ExtractAssociatedIcon(args[0]);
                form.ShowInTaskbar = false;
                form.BackColor = Color.FromArgb(245, 246, 239);
                return form;
            };
            var log = new Dictionary<string, object> {{"desktop", desktop.ToString()}, {"high_contrast", SystemInformation.HighContrast}};
            log["caption_contrast"] = CheckPalettes(frame, role);
            using (var master = create("Main")) {
                master.Show(); Pump();
                log["main"] = Inspect(master, "main", args[1]);
                foreach (string name in new string[] {"Assistant", "Document"}) {
                    using (var child = create(name)) {
                        child.Show(master); Pump();
                        log[name.ToLowerInvariant()] = Inspect(child, name.ToLowerInvariant(), args[1]);
                        if (name == "Assistant") {
                            log["background_main_caption_srgb"] = Capture(master, "main-inactive", args[1]);
                            var normal = child.Bounds;
                            child.Size = new Size(normal.Width - 48, normal.Height - 36); Pump();
                            if (child.Width == normal.Width) throw new InvalidOperationException("Child resize failed.");
                            child.WindowState = FormWindowState.Maximized; Pump();
                            child.WindowState = FormWindowState.Normal; Pump();
                            if (child.WindowState != FormWindowState.Normal || child.Width != normal.Width - 48) throw new InvalidOperationException("Restore bounds changed.");
                            log["resize_maximize_restore"] = true;
                        }
                    }
                }
            }
            File.WriteAllText(Path.Combine(args[1], "frames.json"), new JavaScriptSerializer().Serialize(log));
            return 0;
        } catch (Exception error) { File.WriteAllText(Path.Combine(args[1], "failure.txt"), error.ToString()); return 1; }
    }
}
