import ScreenshotViewer from '@/components/ScreenshotViewer';
import { Section, Wide } from '@/components/work/parts';
import { shots } from '@/components/work/shots';

export default function Spotr() {
  return (
    <>
      <Wide>
        <ScreenshotViewer shot={shots.spotrFeed} priority />
      </Wide>

      <Section title="The problem">
        <p>
          A used-car manager spends a lot of the day scrolling through listings and doing the same math over and over.
          Specifically, whether a car is in the right price range, whether it has too many miles, and whether there’s
          enough profit left in it. Spotr does that first pass for them.
        </p>
        <p>
          It pulls in listings from multiple sources, including Marketcheck’s licensed API, and uses the VIN to drop
          duplicates. Then it scores each car against the dealership’s buy box, which is the years, mileage, distance and
          profit they’re looking for.
        </p>
      </Section>

      <Section title="A score you can open up">
        <p>
          It’s easy to ignore a number if you don’t know where it came from. So the score is made of five parts, and
          clicking it shows how many points each one added. If Spotr doesn’t have much information about a car, it says so
          instead of hiding it, because a buyer can still use a rough number as long as they know it’s rough.
        </p>
        <p>
          It’s a set of rules, not a trained model. We used to call it AI scoring in the app, and I changed that because
          it was misleading.
        </p>
      </Section>
      <Wide>
        <ScreenshotViewer shot={shots.spotrScore} />
      </Wide>

      <Section title="An estimate never looks like a price">
        <p>
          The asking price comes from the listing. The retail range, the max offer and the score are Spotr’s own
          estimates. If a buyer mixed those up, they could overpay for a car based on a number nobody actually quoted them.
        </p>
        <p>
          So every value in the scoring code carries its source with it, and the label under each number is read from that
          instead of being typed into the page. That way a label can’t drift away from what the number really is.
        </p>
      </Section>

      <Section title="Pricing a car against similar ones">
        <p>
          The first version of the estimate started from the asking price, so it always agreed with the seller. A car listed
          way under what it’s worth looked about the same as one at a fair price. Now Spotr can take a group of similar cars,
          work out how much each mile and model year is worth for that model, and price the car from those.
        </p>
        <p>
          It uses medians, because used-car listings always have a few typos and salvage titles in them. If there aren’t
          enough similar cars, it goes back to the old estimate and says so instead of guessing.
        </p>
        <p>
          I wanted to measure it instead of just trusting it, so the tests build a simulated market of 1,000 cars where the
          real value of each one is known. The typical error is under 3%, and it finds 93 of the 100 bargains hidden in there,
          with 14 false alarms. The old version couldn’t find any. It’s a simulated market though, so it doesn’t show how
          accurate it’d be on real prices.
        </p>
      </Section>
      <Wide>
        <ScreenshotViewer shot={shots.spotrSimilar} />
      </Wide>

      <Section title="Dealerships can’t see each other’s data">
        <p>
          Each dealership’s cars, notes and offers are in their own workspace. The usual way to keep them apart is to add a
          filter to every query, but then one forgotten filter shows someone else’s data. So the API routes never get the
          normal database client. They get one that’s already limited to the workspace of whoever is signed in. The tests put
          two dealerships in one database and make sure one can’t reach the other’s data.
        </p>
        <p>
          The live demo runs on the same thing. Everyone who opens it gets their own workspace full of made-up cars, and it
          deletes itself a day later.
        </p>
      </Section>

      <Section title="Fast, but hard to misfire">
        <p>
          Buyers go through dozens of cars in a row, so the whole feed works from the keyboard. There are two things a
          shortcut can’t do, though. It can’t start a new pull of listings, because that costs money, and it
          can’t skip the question about why you’re passing on a car. Those are the only two places where a stray key
          would cost something.
        </p>
      </Section>

      <Section title="Keeping it safe to change">
        <p>
          More than 450 unit and component tests cover the scoring, the pricing, the buy box, signing in and the main pages.
          Playwright runs through what a buyer actually does and compares a screenshot of every page in dark mode, light mode
          and on a phone. All of it runs on every pull request.
        </p>
      </Section>

      <Section title="What’s next">
        <p>
          Right now, a real listing only gets compared with similar cars when a buyer asks for it, and there’s a daily limit.
          The next big step is a licensed source with enough sold cars to price the whole feed that way. Accounts are also
          still made by hand, so I want to add invites and roles.
        </p>
      </Section>
    </>
  );
}
