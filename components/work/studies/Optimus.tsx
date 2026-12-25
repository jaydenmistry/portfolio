import ScreenshotViewer from '@/components/ScreenshotViewer';
import { External, Section, Wide } from '@/components/work/parts';
import { shots } from '@/components/work/shots';

export default function Optimus() {
  return (
    <>
      <Wide>
        <ScreenshotViewer shot={shots.optimusOverview} priority />
      </Wide>

      <Section title="What it does">
        <p>
          Restaurants run out of things, and they also lose things they can’t explain. Optimus forecasts how much of each
          ingredient every store will use, and turns that into the day it’ll run out. When stock disappears without a sale
          to explain it, Optimus flags it and says in plain English what it expected to see.
        </p>
        <p>
          Then it looks for a nearby store that has extra. Moving stock from a store 8 km away is faster than a new order, and
          it uses up food that might’ve expired somewhere else. A store never gives away anything it’ll need itself.
        </p>
        <p>
          At the hackathon, an Arduino also sent in live temperatures from a sensor. The demo uses a simulator for that now.
        </p>
      </Section>
      <Wide>
        <ScreenshotViewer shot={shots.optimusTransfers} />
      </Wide>

      <Section title="Why there’s no machine learning">
        <p>
          We had made-up data and one weekend, so there was nothing real to train on. More importantly, a store manager
          won’t act on a number they don’t trust. So every result is a rule that can explain itself, and each item
          gets a grade from A to F for how much you can trust its count.
        </p>
      </Section>

      <Section title="From 4 seconds to 0.6">
        <p>
          After the hackathon, the overview page took 3 to 4 seconds to load. It was running the forecast about 3,500 times
          for every visit, and each one made its own database query. Now it loads everything it needs in a few large queries at
          the start and does the math in memory, which takes about 0.6 seconds.
        </p>
        <p>
          I only kept the change after checking that the answers were identical for all 1,000 combinations of store and item.
        </p>
      </Section>

      <Section title="A demo that doesn’t go stale">
        <p>
          The dashboard is about yesterday’s inventory, so a data set made once was out of date the next day. Now a
          simulator adds each new day of sales, deliveries and counts by itself.
        </p>
        <p>
          Visitors can also set off events, like a cooler failing or a big catering order, and watch the dashboard react.
          Every change an event makes is written down so it can be undone exactly when it ends. You can{' '}
          <External href="https://optimus.jmistry.com">try one yourself</External>. Everything in the demo is simulated, and
          the project isn’t affiliated with Chipotle.
        </p>
      </Section>
    </>
  );
}
