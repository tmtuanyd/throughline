import { expect, test } from "vitest";
import { assertPublicUrl, containsQuote } from "./web-page";

test("finds a quote through markup, entities and curly punctuation", () => {
  expect(containsQuote("<p>They&#8217;re <b>so</b>\n comfy &mdash; I forgot them.</p>", "They're so comfy - I forgot them")).toBe(true);
});

test("does not find words that only appear in scripts, or part of a longer word", () => {
  expect(containsQuote("<script>it runs small</script><p>Nice</p>", "it runs small")).toBe(false);
  expect(containsQuote("<p>it runs smaller</p>", "it runs small")).toBe(false);
});

test.each(["http://127.0.0.1/", "http://10.1.2.3/", "http://169.254.169.254/latest", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://localhost:3000/", "file:///etc/passwd"])(
  "refuses %s",
  async (url) => {
    await expect(assertPublicUrl(new URL(url))).rejects.toThrow();
  },
);

test("allows a public address", async () => {
  await expect(assertPublicUrl(new URL("http://93.184.215.14/"))).resolves.toBeUndefined();
});
