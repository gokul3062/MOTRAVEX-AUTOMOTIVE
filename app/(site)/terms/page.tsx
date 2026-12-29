import type { Metadata } from "next";
import { PageHead } from "@/components/site/PageHead";

export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <>
      <PageHead title="Terms" back={["/", "Home"]} />
      <div className="on-dark bg-obsidian py-10 lg:py-16"><div className="wrap"><div className="prose-page">
        <h2 className="!mt-0">Car listings</h2>
        <p>We take care to describe each car accurately, but a listing is not an offer to sell. Prices and availability can change. Please check the car and its documents before you buy. Cars marked as demo listings are examples and are not for sale.</p>
        <h2>Requests</h2>
        <p>Sending an enquiry, viewing request, valuation request or workshop booking does not create a contract. A time is confirmed only when our staff confirm it.</p>
        <h2>Valuations</h2>
        <p>A valuation given from details or photos is an estimate. The final figure depends on seeing the car and its papers.</p>
        <h2>Workshop</h2>
        <p>Work and its cost are agreed with you before it starts. If we find something more, we ask first.</p>
        <h2>Photos and models</h2>
        <p>Photos on the demo listings, service pages and elsewhere on the site are licensed from <a href="https://www.pexels.com/license/">Pexels</a> and don&rsquo;t show our premises or stock. The demonstration car in the 360° viewer is adapted from <a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept">Car Concept</a> by Eric Chadwick and Darmstadt Graphics Group, used under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; the paint was changed and the number plate removed.</p>
        <p>Car makers&rsquo; names are used only to describe the cars. MOTRAVEX is an independent business.</p>
      </div></div></div>
    </>
  );
}
