/* Builds Pigeon Plotter dailies off the page's main thread.
   In:  {id, day, seed, have}   day = YYYYMMDD, seed = the daily seed, have = {ver, lv} of a saved copy, if any
   Out: {id, fresh:true}        the saved copy was built by this same code for this day's level, so keep it
        {id, ver, pack}         a newly built puzzle in saved form (PigeonCore.pack), with the code version that built it
        {id, error}             the build failed */
importScripts('pigeon-core.js');
onmessage=e=>{
  const {id,day,seed,have}=e.data||{};
  try{
    const lv=PigeonCore.levelForDay(day);
    if(have&&have.ver===PigeonCore.VER&&have.lv===lv){postMessage({id,fresh:true});return}
    const P=PigeonCore.buildDaily(lv,seed,PigeonCore.wantForDay(day));
    postMessage(P?{id,ver:PigeonCore.VER,pack:PigeonCore.pack(P,lv)}:{id,error:'no puzzle'});
  }catch(err){postMessage({id,error:String(err&&err.message||err)})}
};
