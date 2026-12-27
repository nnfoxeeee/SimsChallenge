using System;
using System.IO;
using System.Windows.Forms;
using System.Threading;
using System.Threading.Tasks;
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
  bool first;
  using(var guard=new Mutex(true,@"Local\SimChallenge-"+System.Security.Principal.WindowsIdentity.GetCurrent().User.Value+TestId,out first)){
   if(!first){MessageBox.Show("SimChallenge уже запущен. Переключитесь на открытое окно.","SimChallenge");return;}
   Application.Run(new Host());
  }
 }
 static string Sandbox(){
  Guid id;
  var args=Environment.GetCommandLineArgs();
  return args.Length>=3&&args[1]=="--test-profile"&&Guid.TryParse(args[2],out id)?id.ToString():"";
 }
 static readonly string TestId=Sandbox();
 static readonly string Root=TestId==""?Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData):Path.Combine(Path.GetTempPath(),"SimChallengeTests",TestId);
 static readonly string DataDir=Path.Combine(Root,"SimChallenge","Data");
 static readonly string Library=Path.Combine(DataDir,"library.json");
 static readonly string Legacy=Path.Combine(Root,"LumaDynasty");
 static readonly string Exports=Path.Combine(Legacy,"Challenges");
 readonly System.Collections.Generic.Dictionary<string,string> exportedPaths=new System.Collections.Generic.Dictionary<string,string>();
 void ExportChallenge(string message){
  int end=message.IndexOf('\n',9);
  string id=Guid.ParseExact(message.Substring(9,end-9),"D").ToString("N");
  int start=message.IndexOf('\n',end+1);
  string title=message.Substring(end+1,start-end-1);
  foreach(char c in Path.GetInvalidFileNameChars())title=title.Replace(c,'_');
  if(title.Length>80)title=title.Substring(0,Char.IsHighSurrogate(title[79])?79:80);
  string raw=message.Substring(start+1);
  Directory.CreateDirectory(Exports);
  string suffix=" - "+id+".json";
  var path=Path.Combine(Exports,"SC - "+title.Trim()+suffix);
  if(raw.Length!=0){
   string temp=Path.Combine(Exports,id+".tmp");
   File.WriteAllText(temp,raw,new System.Text.UTF8Encoding(false));
   if(File.Exists(path))File.Replace(temp,path,null);
   else File.Move(temp,path);
  }
  string old;
  if(exportedPaths.TryGetValue(id,out old)&&File.Exists(old)&&(raw.Length==0||!String.Equals(old,path,StringComparison.OrdinalIgnoreCase))){
   if(File.ReadAllText(old).Contains("\"portableId\":\""+Guid.ParseExact(id,"N").ToString()+"\""))File.Delete(old);
  }
  if(raw.Length==0)exportedPaths.Remove(id);else exportedPaths[id]=path;
 }
 static readonly string Recovery=Path.Combine(Root,"SimChallenge","RecoveryWebView");
 static void Log(string message){
  try{
   Directory.CreateDirectory(DataDir);
   File.AppendAllText(Path.Combine(DataDir,"startup.log"),DateTime.Now.ToString("s")+" "+message+Environment.NewLine);
  }catch(IOException){}catch(UnauthorizedAccessException){}
 }
 static string LoadLibrary(){
  var json=new System.Web.Script.Serialization.JavaScriptSerializer{MaxJsonLength=int.MaxValue};
  bool exists=false;
  foreach(var path in new[]{Library,Library+".bak",Library+".daily"}){
   if(!File.Exists(path))continue;
   exists=true;
   try{
    var raw=File.ReadAllText(path);
    var obj=json.Deserialize<System.Collections.Generic.Dictionary<string,object>>(raw);
    if(!(obj["nick"] is string)||!(obj["list"] is System.Collections.ArrayList))throw new InvalidDataException();
    if(path!=Library){
     if(File.Exists(Library))File.Move(Library,Library+".damaged-"+DateTime.UtcNow.Ticks);
     File.Copy(path,Library);
     MessageBox.Show("Библиотека восстановлена из резервной копии. Проверьте последние изменения.","SimChallenge");
    }
    return raw;
   }catch(Exception e){Log("Read "+path+" "+e.GetType().Name);}
  }
  if(exists)throw new InvalidDataException("Не удалось прочитать библиотеку и резервные копии.");
  return "";
 }
 static void Store(string raw){
  Directory.CreateDirectory(DataDir);
  string tmp=Library+".tmp";
  using(var file=new FileStream(tmp,FileMode.Create,FileAccess.Write,FileShare.None)){
   var bytes=System.Text.Encoding.UTF8.GetBytes(raw);
   file.Write(bytes,0,bytes.Length);file.Flush(true);
  }
  if(File.Exists(Library)){
   if(!File.Exists(Library+".daily")||File.GetLastWriteTime(Library+".daily").Date<DateTime.Today){
    File.Copy(Library,Library+".daily",true);
    File.SetLastWriteTime(Library+".daily",DateTime.Now);
   }
   File.Replace(tmp,Library,Library+".bak");
  }else File.Move(tmp,Library);
 }
 static void CopyLegacy(string target){
  var path=Path.Combine("EBWebView","Default","IndexedDB");
  string source=Path.Combine(Legacy,path);
  if(!Directory.Exists(source))return;
  foreach(var dir in Directory.GetDirectories(source,"https_luma.example_0.indexeddb.*")){
   var dest=Path.Combine(target,path,Path.GetFileName(dir));
   Directory.CreateDirectory(dest);
   foreach(var f in Directory.GetFiles(dir)){
    if(Path.GetFileName(f)!="LOCK")File.Copy(f,Path.Combine(dest,Path.GetFileName(f)));
   }
  }
 }
 Host(){
  Text="SimChallenge"; FormBorderStyle=FormBorderStyle.None; MinimumSize=new System.Drawing.Size(490,400);
  Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  Width=1180; Height=Math.Min(850,Screen.PrimaryScreen.WorkingArea.Height); StartPosition=FormStartPosition.CenterScreen;
  Shown+=async delegate {
   string library;
   try{library=LoadLibrary();}
   catch(Exception e){Log(e.ToString());MessageBox.Show(e.Message+"\n"+DataDir,"SimChallenge");Close();return;}
   bool recovery=Array.Exists(Environment.GetCommandLineArgs(),a=>a=="--recover");
   for(int attempt=recovery?2:0;attempt<3;attempt++){
   if(attempt>0&&!recovery){await Task.Delay(1500);if(IsDisposed)return;}
   var web=new WebView2{Dock=DockStyle.Fill};
   Controls.Add(web);
   try {
    var dir=attempt<2?Legacy:Recovery;
    if(attempt==2&&library==""){
     dir=Recovery+"-"+Guid.NewGuid().ToString("N");
     CopyLegacy(dir);
    }
    Log("WebView2 attempt "+(attempt+1)+" version "+Current);
    await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null,dir));
    if(IsDisposed)return;
    var core=web.CoreWebView2;
    Log("Ready "+core.Environment.BrowserVersionString);
    core.WebMessageReceived+=async (s,e)=>{
     if(e.Source!="https://luma.example/index.html")return;
     var a=e.TryGetWebMessageAsString();
     if(a=="open-exports"||a.StartsWith("portable:")){
      try{
       if(a=="open-exports"){
        Directory.CreateDirectory(Exports);
        System.Diagnostics.Process.Start("explorer.exe","\""+Exports+"\"");
       }else ExportChallenge(a);
      }catch(Exception error){Log("Export "+error.GetType().Name);core.PostWebMessageAsString("export-error");}
      return;
     }
     if(a=="load-library"){
      core.PostWebMessageAsString("library:"+library);
      if(attempt==2)core.PostWebMessageAsString("recovery");
      return;
     }
     if(a.StartsWith("store:")){
      try{var value=a.Substring(6);Store(value);library=value;}
      catch(Exception error){Log("Save "+error.GetType().Name);core.PostWebMessageAsString("save-error");}
      return;
     }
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
    return;
   } catch(Exception ex){
    Log(ex.ToString());web.Dispose();
    if(IsDisposed)return;
    if(attempt<2)continue;
    MessageBox.Show("Не удалось запустить WebView2. Перезагрузите компьютер или восстановите Microsoft Edge WebView2 Runtime. Не удаляйте папку LumaDynasty.\n\n"+ex.Message+"\n\nЖурнал: "+Path.Combine(DataDir,"startup.log"),"SimChallenge");
    Close();
   }
   }
  };
 }
}
