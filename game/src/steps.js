// Tells the page around the game which steps players take, so that we can see where they give up: { step, city, what, bike, note }.
// The website adds them up by day. Never says who it is, and nothing the player typed or drew. Outside the website it does nothing.
// `what` is the level ('1' to '3') or 'first', 'free', 'own', 'past'. On the start pages it is 'day', 'past' or 'next'.

                                      
                                      

// How long something took, in few enough groups to count
export const within = (ms        ) => (ms < 2000 ? 'under 2 s' : ms < 5000 ? '2 to 5 s' : ms < 10000 ? '5 to 10 s' : 'over 10 s');

// Where in the code an error happened, without its words, as those could hold anything
export function place(error     ) {
  const name = typeof error?.name === 'string' && /^\w{1,30}$/.test(error?.name) ? error.name : 'Error';
  const [, file, line, column] = String(error?.stack ?? '').match(/([\w-]{1,40}\.js):(\d{1,6}):(\d{1,7})/) ?? [];
  return file ? `${name} ${file}:${line}:${column}` : name;
}

const MOST = 5; // errors told each time the page is open

export class Steps {
                                                                  
                          
                        
                            
                            
                              

  constructor(tell                      , version = '') { // the commit, which errors tell too
    this.tell = (step, more = {}) => tell({ step, ...more });
    this.version = version;
    this.where = '';
    this.on = null; // the ride looked at
    this.told = new Set(); // of it
    this.errors = new Set();
  }

  // Told again only after something else was told this way
  once(step        , more                    ) {
    const where = JSON.stringify([step, more]);
    if (this.where !== where) this.tell(step, more);
    this.where = where;
  }

  // How far the player is, asked a few times a second: a map is open, a line is drawn, it reaches the goal, the ride is on, half done.
  // Those of the ride come again when it starts again.
  look(ride                           , route                                                        , spot                    ) {
    this.where = '';
    if (this.on !== route) [this.on, this.told] = [route, new Set()];
    const { told } = this;
    if (ride.clock === 0) for (const step of ['started', 'half']) told.delete(step);
    const roams = spot.what === 'free';
    const is = { map: true, drew: !roams && route.legs.length > 0, whole: !roams && route.complete, started: ride.clock > 0, half: !roams && route.complete && ride.clock > 0 && ride.d > route.length / 2 };
    for (const [step, yes] of Object.entries(is)) if (yes && !told.has(step)) {
      told.add(step);
      this.tell(step, spot);
    }
  }

  trouble(error         ) {
    const note = [place(error), this.version].filter(Boolean).join(' ');
    if (this.errors.has(note) || this.errors.size >= MOST) return;
    this.errors.add(note);
    this.tell('error', { note });
  }
}
