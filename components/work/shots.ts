/**
 * Every screenshot on the site. The files are in public/work, exported at each
 * width below so phones don't download the desktop size.
 */
export type Shot = {
  /** File name without the width and extension. */
  name: string;
  widths: [small: number, large: number];
  /** Of the large file. */
  height: number;
  alt: string;
  caption: string;
};

const shot = (name: string, height: number, alt: string, caption: string, widths: Shot['widths'] = [800, 1600]): Shot => ({
  name,
  widths,
  height,
  alt,
  caption,
});

export const shots = {
  spotrFeed: shot(
    'spotr-feed',
    1000,
    'Spotr’s opportunity feed. A 2013 Porsche 911 scores 71 and is marked Buy, and a 2021 Toyota Tacoma scores 45 and is marked Pass. Each card shows the asking price, an estimated retail range and a max offer.',
    'The opportunity feed, with sample listings and public-domain photos.',
  ),
  spotrCards: shot('spotr-cards', 1093, 'Two listings in Spotr’s feed.', 'Two sample listings.'),
  spotrScore: shot(
    'spotr-score',
    1096,
    'The score opened up on one car: buy box fit 25 of 25, estimated margin 10 of 25, price against estimate 7 of 15, data confidence 10 of 10 and freshness 5 of 5, for 71 out of 100.',
    'Clicking the score shows where every point came from.',
  ),
  spotrSimilar: shot(
    'spotr-similar',
    808,
    'A chart of 38 similar trucks by price and mileage for a 2022 Ford F-150. The estimated range is $35,400 to $39,000, and the asking price of $33,500 sits just below it.',
    'This truck’s asking price is just under what similar ones are listed for. The cars are made up for the demo.',
  ),
  chatRoom: shot(
    'chat-room',
    1000,
    'The chat app with the general room open. Four people are talking, two messages have reactions, and Priya is typing.',
    'The general room, with a sample conversation.',
  ),
  panel: shot(
    'panel',
    870,
    'Two iPad minis running the panel, one in the light theme and one in the dark theme. Each shows the time, the weather, four servers with their CPU, memory and temperature, and a warning about a failing disk.',
    'The overview in its light and dark themes, with sample data.',
  ),
  panelCluster: shot('panel-cluster', 750, 'A theme with a speedometer for each server.', 'Instrument cluster', [500, 1000]),
  panelDepartures: shot('panel-departures', 750, 'A theme that looks like a split-flap departure board, with servers listed as on time or delayed.', 'Departure board', [500, 1000]),
  panelRack: shot('panel-rack', 750, 'A theme that looks like a server rack, with an LCD and blinking drive lights for each server.', 'Server rack', [500, 1000]),
  panelAurora: shot('panel-aurora', 750, 'A theme with green northern lights behind the server cards.', 'Aurora, which changes color with the servers’ health', [500, 1000]),
  optimusOverview: shot(
    'optimus-overview',
    1000,
    'The Optimus overview: 7 critical stockouts, 108 items with low confidence, 16 transfer opportunities, live sensor readings, and a table of items at risk.',
    'The overview page. Everything in the demo is simulated.',
  ),
  optimusTransfers: shot(
    'optimus-transfers',
    1000,
    'The transfers page, recommending that 46 units of sour cream move from one store to another 4 km away, with days of cover before and after for both stores.',
    'A recommended transfer, with what it does to both stores.',
  ),
} satisfies Record<string, Shot>;

export const shotSrc = (s: Shot, width: number = s.widths[1]) => `/work/${s.name}-${width}.webp`;
export const shotSrcSet = (s: Shot) => s.widths.map((w) => `${shotSrc(s, w)} ${w}w`).join(', ');
