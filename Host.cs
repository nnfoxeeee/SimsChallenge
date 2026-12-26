using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
partial class Host : Form {
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool ReleaseCapture();
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h,int m,IntPtr w,IntPtr l);
 [System.Runtime.InteropServices.DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h,int n,ref int v,int size);
 protected override void OnResize(EventArgs e){
  base.OnResize(e);
  if(WindowState==FormWindowState.Normal){
   using(var path=new System.Drawing.Drawing2D.GraphicsPath()){
    int d=30;
    path.AddArc(0,0,d,d,180,90);path.AddArc(Width-d,0,d,d,270,90);
    path.AddArc(Width-d,Height-d,d,d,0,90);path.AddArc(0,Height-d,d,d,90,90);
    path.CloseFigure();Region=new System.Drawing.Region(path);
   }
  }else Region=null;
 }
 [STAThread] static void Main(){
  Application.EnableVisualStyles();
  Application.Run(new Host());
 }
 Host(){
  Text="SimChallenge"; FormBorderStyle=FormBorderStyle.None; MinimumSize=new System.Drawing.Size(490,400);
  Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  Width=1180; Height=Math.Min(850,Screen.PrimaryScreen.WorkingArea.Height); StartPosition=FormStartPosition.CenterScreen;
  var web=new WebView2{Dock=DockStyle.Fill};
  Controls.Add(web);
  Shown+=async delegate {
   try {
    var dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LumaDynasty");
    await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null,dir));
    var core=web.CoreWebView2;
    core.WebMessageReceived+=async (s,e)=>{
     if(e.Source!="https://luma.example/index.html")return;
     var a=e.TryGetWebMessageAsString();
     if(a=="check"||a=="install"){await Update(core,a);return;}
     if(a=="close")Close();
     if(a=="min")WindowState=FormWindowState.Minimized;
     if(a=="max"){MaximizedBounds=Screen.FromControl(this).WorkingArea;WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;}
     if(a=="drag"||a=="resize"){
      ReleaseCapture();SendMessage(Handle,161,(IntPtr)(a=="drag"?2:17),IntPtr.Zero);
     }
    };
    core.SetVirtualHostNameToFolderMapping("luma.example",Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"app"),CoreWebView2HostResourceAccessKind.DenyCors);
    core.NavigationStarting+=(s,e)=>{e.Cancel=!e.Uri.StartsWith("https://luma.example/");};
    core.NewWindowRequested+=(s,e)=>e.Handled=true;
    core.Settings.AreDefaultContextMenusEnabled=false;
    core.Navigate("https://luma.example/index.html");
   } catch(Exception ex){MessageBox.Show(ex.Message);Close();}
  };
 }
}
