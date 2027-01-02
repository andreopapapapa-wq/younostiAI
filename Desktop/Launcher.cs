using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
class Yunosti {
 [STAThread] static void Main(){
  var dir=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Runtime");
  try{
   var start=new ProcessStartInfo(Path.Combine(dir,"node.exe"),"native.cjs");
   start.UseShellExecute=false;
   start.WorkingDirectory=dir;
   start.CreateNoWindow=true;
   start.RedirectStandardError=true;
   using(var child=Process.Start(start)){
    string log=child.StandardError.ReadToEnd();
    child.WaitForExit();
    if(child.ExitCode!=0){
     File.WriteAllText(Path.Combine(dir,"error.log"),log);
     MessageBox.Show("Game could not start. Check GPU drivers (OpenGL 3.3) and Runtime/error.log.\n"+log.Substring(0,Math.Min(400,log.Length)),"Yunosti");
    }
   }
  }catch(Exception e){MessageBox.Show(e.Message,"Yunosti");}
 }
}
