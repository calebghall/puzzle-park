/* Builds Squirrel Tricks dailies off the page's main thread.
   In:  {id, day, seed, have}   day = YYYYMMDD, seed = the daily seed, have = {ver, lv} of a saved copy, if any
   Out: {id, fresh:true}        the saved copy was built by this same code for this day's level, so keep it
        {id, ver, pack}         a newly built puzzle in saved form (SquirrelCore.pack), with the code version that built it
        {id, error}             the build failed */
importScripts('squirrel-core.js');
onmessage=e=>{
  const {id,day,seed,have}=e.data||{};
  try{
    const lv=SquirrelCore.levelForDay(day);
    if(have&&have.ver===SquirrelCore.VER&&have.lv===lv){postMessage({id,fresh:true});return}
    const P=SquirrelCore.buildDaily(day,seed);
    postMessage(P?{id,ver:SquirrelCore.VER,pack:SquirrelCore.pack(P,lv)}:{id,error:'no puzzle'});
  }catch(err){postMessage({id,error:String(err&&err.message||err)})}
};
