using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

namespace Oryvia.Desktop
{
    internal enum WindowRole { Main, Assistant, Document }

    internal class WorkspaceFrame : Form
    {
        private readonly WindowRole role;
        private bool active;
        private const int DefaultColor = -1;
        private Color seam;

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int length);
        [DllImport("user32.dll")]
        private static extern uint GetDpiForWindow(IntPtr hwnd);

        internal WorkspaceFrame(WindowRole role)
        {
            this.role = role;
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.Manual;
            // Create the handle on the intended display before WinForms measures child controls.
#if TEST_COPY
            // --test-copy (test configuration only): placed off the visible screen, with no taskbar button (see Program.TestCopy).
            Location = Program.TestCopy ? OffScreen : Screen.FromPoint(Cursor.Position).WorkingArea.Location;
            if (Program.TestCopy) ShowInTaskbar = false;
#else
            Location = Screen.FromPoint(Cursor.Position).WorkingArea.Location;
#endif
            FormBorderStyle = FormBorderStyle.Sizable;
            ResizeRedraw = true;
        }
#if TEST_COPY
        // Off the visible area. The window is not minimised: a minimised WebView2 window stops painting, and the page's start depends on painting.
        private static readonly Point OffScreen = new Point(-32000, -32000);
        // A test copy (--test-copy) is shown without taking focus; the user's application never has this.
        protected override bool ShowWithoutActivation { get { return Program.TestCopy; } }
        // WS_EX_NOACTIVATE for test copies only: a window with it never becomes the foreground window, not even when it appears.
        protected override CreateParams CreateParams
        {
            get
            {
                var parameters = base.CreateParams;
                if (Program.TestCopy) parameters.ExStyle |= 0x08000000;
                return parameters;
            }
        }
#endif

        internal double ScaleFor(IntPtr handle)
        {
            try {
                uint dpi = GetDpiForWindow(handle);
                if (dpi > 0) return dpi / 96.0;
            } catch (EntryPointNotFoundException) { }
            using (var graphics = CreateGraphics()) return graphics.DpiX / 96.0;
        }

        private static Size Fit(Size logical, Rectangle area, double scale, int margin)
        {
            // Both bounds are physical pixels, including the title bar and resize borders.
            int gap = (int)Math.Round(margin * scale);
            return new Size(Math.Min((int)Math.Round(logical.Width * scale), Math.Max(1, area.Width - 2 * gap)),
                            Math.Min((int)Math.Round(logical.Height * scale), Math.Max(1, area.Height - 2 * gap)));
        }

        private void UpdateMinimum(Rectangle area, double scale)
        {
            var min = role == WindowRole.Main ? new Size(480, 360) : new Size(360, 340);
            MinimumSize = Fit(min, area, scale, 8);
        }

        protected override void OnLoad(EventArgs e)
        {
            var anchor = Owner == null ? Handle : Owner.Handle;
            var area = Screen.FromHandle(anchor).WorkingArea;
            double scale = ScaleFor(anchor);
            UpdateMinimum(area, scale);
            Size desired = role == WindowRole.Main ? new Size(1320, 880) :
                           role == WindowRole.Assistant ? new Size(608, 752) : new Size(950, 720);
            Size size = Fit(desired, area, scale, role == WindowRole.Main ? 24 : 12);
            var center = Owner == null ? area : Owner.Bounds;
            int left = center.Left + (center.Width - size.Width) / 2;
            int top = center.Top + (center.Height - size.Height) / 2;
            if (role == WindowRole.Assistant && Owner != null) {
                int gap = (int)Math.Round(12 * scale);
                left = center.Right + gap + size.Width <= area.Right ? center.Right + gap : center.Right - size.Width - gap;
            }
            Bounds = new Rectangle(Math.Max(area.Left, Math.Min(left, area.Right - size.Width)),
                                   Math.Max(area.Top, Math.Min(top, area.Bottom - size.Height)), size.Width, size.Height);
#if TEST_COPY
            if (Program.TestCopy) Location = OffScreen;
#endif
            base.OnLoad(e);
        }

        private static bool DarkTheme()
        {
            try {
                var value = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", null);
                return value is int && (int)value == 0;
            } catch (System.Security.SecurityException) { return false; }
              catch (UnauthorizedAccessException) { return false; }
              catch (System.IO.IOException) { return false; }
        }

        private void FrameAttribute(int attribute, int value)
        {
            // Unsupported attributes return an HRESULT and leave the system-drawn frame intact.
            DwmSetWindowAttribute(Handle, attribute, ref value, sizeof(int));
        }

        private struct FrameColors
        {
            internal Color Caption, Ink, Border;
            internal FrameColors(int caption, int ink, int border)
            {
                Caption = Color.FromArgb(unchecked((int)0xff000000) | caption);
                Ink = Color.FromArgb(unchecked((int)0xff000000) | ink);
                Border = Color.FromArgb(unchecked((int)0xff000000) | border);
            }
        }

        private static FrameColors ColorsFor(WindowRole role, bool dark, bool active)
        {
            if (role == WindowRole.Main)
                return active ? new FrameColors(dark ? 0x152d24 : 0x203e33, 0xf5f2e6, 0x587368)
                              : new FrameColors(dark ? 0x26332d : 0x455b51, 0xedeee8, 0x697b71);
            if (dark)
                return active ? new FrameColors(role == WindowRole.Assistant ? 0x293d32 : 0x313a35, 0xf4f0e2, 0x718476)
                              : new FrameColors(0x303832, 0xe4e7df, 0x5d6961);
            if (role == WindowRole.Assistant)
                return active ? new FrameColors(0xe4ebdf, 0x213c30, 0x728872)
                              : new FrameColors(0xecefe8, 0x44554a, 0x9ca99d);
            return active ? new FrameColors(0xf1eddf, 0x333e32, 0x8e907b)
                          : new FrameColors(0xf2f0e8, 0x50564a, 0xaaac9f);
        }

        protected override void OnPaintBackground(PaintEventArgs e)
        {
            base.OnPaintBackground(e);
            if (Padding.Top > 0) {
                using (var brush = new SolidBrush(seam))
                    e.Graphics.FillRectangle(brush, 0, 0, ClientSize.Width, Padding.Top);
            }
        }

        private void RefreshFrame()
        {
            if (!IsHandleCreated || IsDisposed) return;
            bool systemColors = SystemInformation.HighContrast;
            bool dark = !systemColors && DarkTheme();
            FrameColors colors = ColorsFor(role, dark, active);
            seam = colors.Border;
            // The one-DIP divider is outside the browser's content and scales with the host monitor.
            int divider = systemColors ? 0 : Math.Max(1, (int)Math.Round(ScaleFor(Handle), MidpointRounding.AwayFromZero));
            if (Padding.Top != divider) Padding = new Padding(0, divider, 0, 0);
            if (divider > 0) Invalidate(new Rectangle(0, 0, ClientSize.Width, divider));
            try {
                FrameAttribute(20, !systemColors && (dark || role == WindowRole.Main) ? 1 : 0);
                FrameAttribute(33, systemColors ? 0 : role == WindowRole.Main ? 2 : 3);
                FrameAttribute(34, systemColors ? DefaultColor : ColorTranslator.ToWin32(colors.Border));
                FrameAttribute(35, systemColors ? DefaultColor : ColorTranslator.ToWin32(colors.Caption));
                FrameAttribute(36, systemColors ? DefaultColor : ColorTranslator.ToWin32(colors.Ink));
            } catch (DllNotFoundException) { }
              catch (EntryPointNotFoundException) { }
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); RefreshFrame(); }
        protected override void OnActivated(EventArgs e) { base.OnActivated(e); active = true; RefreshFrame(); }
        protected override void OnDeactivate(EventArgs e) { base.OnDeactivate(e); active = false; RefreshFrame(); }

        protected override void WndProc(ref Message m)
        {
            const int DpiChanged = 0x02e0, ThemeChanged = 0x031a, SettingsChanged = 0x001a;
            if (m.Msg == DpiChanged && m.LParam != IntPtr.Zero) {
                // lParam starts with the suggested RECT's top-left in the destination monitor.
                var next = new Point(Marshal.ReadInt32(m.LParam), Marshal.ReadInt32(m.LParam, 4));
                UpdateMinimum(Screen.FromPoint(next).WorkingArea, (m.WParam.ToInt64() & 0xffff) / 96.0);
            }
            base.WndProc(ref m);
            if (m.Msg == ThemeChanged || m.Msg == SettingsChanged || m.Msg == DpiChanged) RefreshFrame();
        }
    }
}
