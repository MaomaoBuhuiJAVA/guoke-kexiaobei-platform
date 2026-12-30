import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const home = fs.readFileSync(path.resolve("src/components/AgentHome.tsx"), "utf8");
const nav = fs.readFileSync(path.resolve("src/components/MobileAppNav.tsx"), "utf8");
const styles = fs.readFileSync(path.resolve("app/globals.css"), "utf8");

test("keeps the signed-in science park shortcut in the mobile bottom bar, without a second header link", () => {
  // ScienceGamesNavigation.test.tsx renders the guest and signed-in variants.
  // These complementary checks pin the icon, accessibility and responsive sizing.
  const header = home.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];
  assert.ok(header);
  assert.doesNotMatch(header, /\/games|Gamepad2|科学乐园/);
  assert.match(home, /const mobileNavItems[^=]*=\s*initialUser\s*\?\s*\[\.\.\.homeCategoryItems,\s*\{ key: "games", label: "科学乐园", href: "\/games", icon: Gamepad2 \}\]\s*:\s*homeCategoryItems;/);
  assert.match(home, /<MobileAppNav\s+items=\{mobileNavItems\}/);
  assert.match(nav, /<nav\s+className="home-bottom-nav lg:hidden"\s+aria-label="移动端主导航"/);
  const link = nav.match(/<Link\b([\s\S]*?)<\/Link>/)?.[1];
  assert.ok(link);
  assert.match(link, /href=\{item\.href\}/);
  assert.match(link, /<Icon aria-hidden="true" size=\{18\}[^>]*\/>[\s\S]*\{item\.label\}/);
  assert.match(styles, /@media \(max-width: 1023px\)[\s\S]*?\.home-bottom-nav\s*\{[^}]*position:\s*fixed;[^}]*bottom:\s*0;[^}]*display:\s*grid/);
  assert.match(styles, /\.home-bottom-nav__item\s*\{[^}]*min-height:\s*42px/);
});
