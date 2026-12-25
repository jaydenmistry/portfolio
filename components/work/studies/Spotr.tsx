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
          About 300 unit and component tests cover the scoring, the buy box, signing in and the main pages. Playwright runs
          through what a buyer actually does and compares a screenshot of every page in dark mode, light mode and on a phone.
          All of it runs on every pull request.
        </p>
      </Section>

      <Section title="What’s next">
        <p>
          The estimates are anchored to the asking price right now. The biggest improvement would be real sold prices, once
          there’s an approved source for them.
        </p>
      </Section>
    </>
  );
}
