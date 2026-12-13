const {app,BrowserWindow,session}=require('electron')
function openGame(){
  const window=new BrowserWindow({width:1280,height:800,minWidth:640,minHeight:420,backgroundColor:'#081c31',autoHideMenuBar:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}})
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  window.webContents.on('will-navigate',event=>event.preventDefault())
  window.loadFile('IsletArcade.html')
}
app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((contents,permission,callback)=>callback(false))
  openGame()
  app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)openGame()})
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
