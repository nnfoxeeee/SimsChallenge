using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;

partial class Host {
 const string Repo="nnfoxeeee/SimsChallenge";
 const string Setup="SimChallenge-Setup.exe";
 static readonly JavaScriptSerializer Json=new JavaScriptSerializer();
 static readonly HttpClient Client=new HttpClient { Timeout=TimeSpan.FromMinutes(3) };
 static readonly Version Current=typeof(Host).Assembly.GetName().Version;
 class Asset { public string name; public string digest; public long size; public string browser_download_url; }
 class Release { public string tag_name; public bool prerelease; public bool draft; public Asset[] assets; }
 bool updating;
 Asset pending;
 void Reply(CoreWebView2 core,string status,string detail=""){
  if(!IsDisposed && !Disposing) core.PostWebMessageAsJson(Json.Serialize(new {status,detail,current=Current.ToString(3)}));
 }
 async Task Update(CoreWebView2 core,string command){
  if(updating)return;
  updating=true;
  string temp=null;
  try {
   ServicePointManager.SecurityProtocol|=SecurityProtocolType.Tls12;
   if(Client.DefaultRequestHeaders.UserAgent.Count==0)
    Client.DefaultRequestHeaders.UserAgent.ParseAdd("SimChallenge/"+Current.ToString(3));
   if(command=="check"){
    pending=null;
    var response=await Client.GetAsync("https://api.github.com/repos/"+Repo+"/releases/latest");
    using(response){
     if(response.StatusCode==HttpStatusCode.NotFound){Reply(core,"latest");return;}
     response.EnsureSuccessStatusCode();
     var release=Json.Deserialize<Release>(await response.Content.ReadAsStringAsync());
     Version next;
     if(release.draft||release.prerelease||!Version.TryParse(release.tag_name.TrimStart('v'),out next))throw new InvalidDataException();
     if(next<=Current){Reply(core,"latest");return;}
     var url="https://github.com/"+Repo+"/releases/download/v"+next+"/"+Setup;
     var asset=Array.Find(release.assets,a=>a.name==Setup&&a.browser_download_url==url);
     if(asset==null||asset.size<1||asset.size>200000000||asset.digest==null||!asset.digest.StartsWith("sha256:"))throw new InvalidDataException();
     pending=asset;
     Reply(core,"available",next.ToString());
    }
    return;
   }
   if(pending==null)throw new InvalidOperationException();
   temp=Path.Combine(Path.GetTempPath(),"SimChallenge-"+Guid.NewGuid().ToString("N")+".exe");
   using(var response=await Client.GetAsync(pending.browser_download_url,HttpCompletionOption.ResponseHeadersRead)){
    response.EnsureSuccessStatusCode();
    using(var input=await response.Content.ReadAsStreamAsync())
    using(var output=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
     byte[] block=new byte[65536];int n,last=-1;long total=0;
     while((n=await input.ReadAsync(block,0,block.Length))>0){
      total+=n;if(total>pending.size)throw new InvalidDataException();
      await output.WriteAsync(block,0,n);
      int pct=(int)(total*100/pending.size);
      if(last!=pct){last=pct;Reply(core,"progress",pct.ToString());}
     }
     if(total!=pending.size)throw new InvalidDataException();
    }
   }
   using(var sha=SHA256.Create())
   using(var file=File.OpenRead(temp)){
    var sum="sha256:"+BitConverter.ToString(sha.ComputeHash(file)).Replace("-","").ToLowerInvariant();
    if(sum!=pending.digest)throw new InvalidDataException();
    if(IsDisposed||Disposing)return;
    Reply(core,"installing");
    Process.Start(new ProcessStartInfo(temp,"/SILENT /NORESTART /UPDATE=1") {UseShellExecute=true});
    temp=null;
   }
   Close();
  } catch(Exception){Reply(core,"error");}
  finally{
   if(temp!=null)try{File.Delete(temp);}catch(IOException){}
   updating=false;
  }
 }
}

