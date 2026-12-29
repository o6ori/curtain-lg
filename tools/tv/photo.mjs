// What a phone sends besides keys: a profile's own picture, and the words of a search. The picture: the page is opened in a tab, a photo chosen, moved and sent, then kept with Save.
import { writeFileSync } from "node:fs";
import { options as profiles } from "./profiles.mjs";
import { startHelpers } from "./setup.mjs";

export const options = profiles;
const picture = "(document.querySelector('.profile-card.focused .profile-avatar-image')||{}).src||''";

export default async (tv) => {
  const helpers = await startHelpers();
  const check = (name, right) => {
    if (!right) throw new Error(name);
    console.log("ok ", name);
  };
  try {
    await tv.open();
    await tv.until("document.querySelector('.profile-card')", 20000);
    await tv.wait(1500);
    await tv.hold("ok", 1100);
    await tv.wait(500);
    await tv.key("ok");
    await tv.until("document.querySelector('[data-focus-key=\"editor:photo-phone\"]')", 5000);
    const typing = "document.activeElement === document.querySelector('[data-role=\"editor-name-input\"]')";
    const here = `(document.querySelector('.profile-overlay-focusable.focused')||{dataset:{}}).dataset.focusKey`;
    const text = "document.querySelector('.profile-editor-name-text').textContent";
    // LG's keyboard opens for any text field that has the focus.
    check("no text field has the focus before OK", (await tv.js(here)) === "editor:name" && (await tv.js("document.activeElement.tagName")) !== "INPUT");
    await tv.shot("h0-name");
    await tv.key("ok");
    check("OK opens it for typing", await tv.js(typing));
    await tv.js("document.execCommand('insertText', false, 'my')");
    await tv.shot("h0-typing");
    check("what is typed is shown", /my$/.test(await tv.js(text)));
    await tv.js("document.dispatchEvent(new CustomEvent('keyboardStateChange',{detail:{visibility:false}}))");
    check("it is over when LG's keyboard goes away", (await tv.js("document.activeElement.tagName")) !== "INPUT" && (await tv.js(here)) === "editor:name");
    await tv.key("ok");
    await tv.key("ok");
    check("and with Done", (await tv.js("document.activeElement.tagName")) !== "INPUT");
    await tv.key("down");
    check("Down goes to Cancel", (await tv.js(here)) === "editor:cancel");
    await tv.key("up");
    await tv.key("ok");
    await tv.key("back");
    check("Back while typing keeps the editor", (await tv.js(here)) === "editor:name" && (await tv.js("document.activeElement.tagName")) !== "INPUT");
    await tv.key("right");
    check("and Right goes on to the photo", (await tv.js(here)) === "editor:photo-phone");
    await tv.key("up");
    check("Up goes to Save", (await tv.js(here)) === "editor:submit");
    await tv.key("down");
    await tv.shot("h1-editor");
    await tv.key("ok");
    await tv.until("document.querySelector('.phone-dialog-code')", 15000);
    await tv.wait(400);
    await tv.shot("h2-code");
    const page = await tv.js("document.querySelector('.phone-dialog-address').textContent");
    const html = await (await fetch(page)).text();
    writeFileSync(process.env.PHOTO_PAGE || "/tmp/photo-page.html", html);
    const send = async (photo) => (await (await fetch(new URL("api/photo", page), { method: "POST", body: JSON.stringify({ photo }) })).json()).done;
    check("something else than a picture is refused", !(await send("data:text/html;base64,AAAA")) && !(await send("https://pictures.example/a.jpg")));
    check("a broken picture is refused", !(await send("data:image/jpeg;base64,AAAA")));
    const photo = await tv.js("(()=>{const c=document.createElement('canvas');c.width=c.height=400;const d=c.getContext('2d');d.fillStyle='#f4b942';d.fillRect(0,0,400,400);d.fillStyle='#243b6b';d.beginPath();d.arc(200,170,80,0,7);d.fill();d.fillRect(80,270,240,130);return c.toDataURL('image/jpeg',.85)})()");
    check("the photo is taken", await send(photo));
    await tv.wait(1800);
    await tv.shot("h3-chosen");
    await tv.key("left");
    await tv.key("up");
    await tv.key("ok");
    await tv.wait(1500);
    await tv.shot("h4-saved");
    check("it stands on the profile", (await tv.js(picture)) === photo);
    check("the page is gone", (await fetch(page).then((answer) => answer.status, () => 0)) !== 200);
    await tv.key("ok");
    await tv.wait(6000);
    await tv.shot("h5-home");
    check("and in the menu", (await tv.js("document.querySelector('.cp-avatar').style.backgroundImage")).includes("data:image/jpeg"));

    // The same way of asking the phone, for the words of a search.
    await tv.key("back");
    await tv.key("left");
    await tv.key("ok");
    await tv.until("document.querySelector('.sr-page')", 10000);
    await tv.wait(500);
    await tv.key("up", 2, 250);
    await tv.key("right");
    await tv.key("ok");
    await tv.until("document.querySelector('.phone-dialog-code')", 15000);
    await tv.shot("h6-search-code");
    const search = await tv.js("document.querySelector('.phone-dialog-address').textContent");
    const type = (text, done) => fetch(new URL("api/text", search), { method: "POST", body: JSON.stringify({ text, done }) });
    await type("nor", false);
    check("the words show up while they are typed", (await tv.js("document.querySelector('.sr-words-text').textContent")) === "nor");
    await type("north", true);
    await tv.wait(3000);
    check("Show on the TV closes the code", !(await tv.js("!!document.querySelector('.phone-dialog')")));
    check("and there are titles", await tv.js("!!document.querySelector('.sr-card')"));
    await tv.shot("h7-search-found");
  } finally {
    helpers.kill();
  }
};
