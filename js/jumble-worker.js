/* Works out Jumble Gym's medal targets off the page's main thread.
   In:  {id, n, cells, rack}   the board size, the start board (locks included) and the rack
   Out: {id, par}              JumbleCore.analyze() of that puzzle
        {id, error}            the search failed */
self.window = self;
importScripts('jumble-dict.js', 'jumble-core.js');
JumbleCore.init(self.JG_DICT, self.JG_DICT_X);
onmessage = e => {
  const { id, n, cells, rack } = e.data || {};
  try {
    JumbleCore.setBoard(n);
    const a = JumbleCore.analyze(cells, rack);
    postMessage({ id, par: { best: a.best, high: a.high, rb: a.rb, an: a.an, mat: a.mat } });
  } catch (err) { postMessage({ id, error: String(err && err.message || err) }); }
};
