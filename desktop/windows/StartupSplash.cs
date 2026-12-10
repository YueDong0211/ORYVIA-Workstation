using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing.Text;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace Oryvia.Desktop
{
    internal sealed class StartupSplash : Panel
    {
        private const int RevealMilliseconds = 240;
        private const int WordmarkDelay = 65;
        private const int ClientAreaAnimation = 0x1042; // SPI_GETCLIENTAREAANIMATION
        internal static readonly Color Forest = Color.FromArgb(7, 21, 15);
        private static readonly Color Ivory = Color.FromArgb(219, 229, 196);
        private static readonly Color Rice = Color.FromArgb(182, 200, 154);
        private readonly Stopwatch clock = new Stopwatch();
        private readonly Timer frames = new Timer { Interval = 32 };
        private readonly Label status = new Label { TextAlign = ContentAlignment.MiddleCenter, BackColor = Color.Transparent, Visible = false };
        private readonly Timer slowStartup = new Timer { Interval = 3000 };
        private readonly Font wordmark = new Font("Georgia", 39, FontStyle.Regular, GraphicsUnit.Pixel);
        private readonly Bitmap mark;

        [DllImport("user32.dll", SetLastError = true)]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool SystemParametersInfo(int action, int parameter,
            [MarshalAs(UnmanagedType.Bool)] out bool enabled, int flags);

        internal StartupSplash()
        {
            SetStyle(ControlStyles.OptimizedDoubleBuffer | ControlStyles.AllPaintingInWmPaint | ControlStyles.ResizeRedraw, true);
            BackColor = Forest;
            status.ForeColor = Rice;
            status.Font = new Font("Segoe UI", 11, FontStyle.Regular, GraphicsUnit.Point);
            status.AccessibleRole = AccessibleRole.StaticText;
            using (var source = Assembly.GetExecutingAssembly().GetManifestResourceStream("Oryvia.Desktop.BrandIcon"))
            using (var icon = new Icon(source, 128, 128))
            // .NET Framework's raw ICO reader cannot convert this PNG frame.
            using (var nativeIcon = Icon.FromHandle(icon.Handle))
                mark = nativeIcon.ToBitmap();
            Controls.Add(status);
            slowStartup.Tick += (sender, args) => { slowStartup.Stop(); status.Visible = Visible; };
            frames.Tick += (sender, args) =>
            {
                if (clock.ElapsedMilliseconds >= RevealMilliseconds + WordmarkDelay) frames.Stop();
                Invalidate();
            };
        }

        internal string StatusText { set { status.Text = value; } }

        private float ArtworkScale
        {
            get {
                var frame = FindForm() as WorkspaceFrame;
                float scale = frame != null && frame.IsHandleCreated
                    ? (float)frame.ScaleFor(frame.Handle)
                    : DeviceDpi / 96f;
                return Math.Min(scale, ClientSize.Height / 290f);
            }
        }

        protected override void OnLayout(LayoutEventArgs e)
        {
            base.OnLayout(e);
            float scale = ArtworkScale;
            int top = (int)(ClientSize.Height / 2f + 58 * scale);
            status.SetBounds(0, top, ClientSize.Width, (int)(35 * scale));
        }

        protected override void OnVisibleChanged(EventArgs e)
        {
            base.OnVisibleChanged(e);
            if (Disposing || IsDisposed) return;
            frames.Stop();
            slowStartup.Stop();
            status.Visible = false;
            clock.Reset();
            if (!Visible) return;
            slowStartup.Start();
            bool highContrast = SystemInformation.HighContrast;
            BackColor = highContrast ? SystemColors.Window : Forest;
            status.ForeColor = highContrast ? SystemColors.WindowText : Rice;
            bool enabled;
            if (!highContrast && SystemParametersInfo(ClientAreaAnimation, 0, out enabled, 0) && enabled) {
                clock.Start();
                frames.Start();
            }
            Invalidate();
        }

        private static float EaseOut(double elapsed, int delay)
        {
            double progress = Math.Max(0, Math.Min(1, (elapsed - delay) / RevealMilliseconds));
            double tail = 1 - progress;
            return (float)(1 - tail * tail * tail);
        }

        private static void Circle(Graphics graphics, float radius, Color color)
        {
            using (var brush = new SolidBrush(color))
                graphics.FillEllipse(brush, -radius, -radius, 2 * radius, 2 * radius);
        }

        private static void DrawWordmark(Graphics graphics, Font font, Color ink, float reveal)
        {
            const string name = "ORYVIA";
            const int tracking = 9;
            var widths = new float[name.Length];
            float total = tracking * (name.Length - 1);
            using (var format = StringFormat.GenericTypographic)
            using (var brush = new SolidBrush(Color.FromArgb((int)(155 + 100 * reveal), ink))) {
                for (int i = 0; i < name.Length; i++) {
                    widths[i] = graphics.MeasureString(name[i].ToString(), font, PointF.Empty, format).Width;
                    total += widths[i];
                }
                float left = -total / 2;
                for (int i = 0; i < name.Length; i++) {
                    graphics.DrawString(name[i].ToString(), font, brush, left, -12 + 6 * (1 - reveal), format);
                    left += widths[i] + tracking;
                }
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            float scale = ArtworkScale;
            if (scale <= 0) return;
            bool highContrast = SystemInformation.HighContrast;
            double elapsed = frames.Enabled ? clock.ElapsedMilliseconds : RevealMilliseconds + WordmarkDelay;
            float emblem = EaseOut(elapsed, 0);
            float title = EaseOut(elapsed, WordmarkDelay);
            var graphics = e.Graphics;
            var state = graphics.Save();
            try {
                graphics.SmoothingMode = SmoothingMode.AntiAlias;
                graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
                graphics.TextRenderingHint = TextRenderingHint.AntiAliasGridFit;
                graphics.TranslateTransform(ClientSize.Width / 2f, ClientSize.Height / 2f);
                graphics.ScaleTransform(scale, scale);
                if (!highContrast) {
                    Circle(graphics, 355, Color.FromArgb(9, 24, 17));
                    Circle(graphics, 266, Color.FromArgb(10, 27, 19));
                    Circle(graphics, 176, Color.FromArgb(13, 30, 21));
                }

                float size = 92 * (.96f + .04f * emblem);
                var bounds = Rectangle.Round(new RectangleF(-size / 2, -126 + 6 * (1 - emblem), size, size));
                using (var image = new ImageAttributes()) {
                    image.SetColorMatrix(new ColorMatrix { Matrix33 = .67f + .33f * emblem });
                    graphics.DrawImage(mark, bounds, 0, 0, mark.Width, mark.Height, GraphicsUnit.Pixel, image);
                }

                DrawWordmark(graphics, wordmark, highContrast ? SystemColors.WindowText : Ivory, title);
                using (var line = new Pen(highContrast ? SystemColors.WindowText : Color.FromArgb(83, 107, 79)))
                    graphics.DrawLine(line, -27, 46, 27, 46);
            } finally {
                graphics.Restore(state);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) {
                frames.Dispose();
                slowStartup.Dispose();
                status.Font.Dispose();
                mark.Dispose();
                wordmark.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}
