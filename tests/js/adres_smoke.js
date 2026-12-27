/* The tab "Adres" in a real browser, for browser_smoke.js. The registers of PDOK are played back
   from adres_fixtures.json (real answers, shortened), so the test does not depend on PDOK and can
   let a register fail on purpose. Notices about the test address are added to the data the page
   loads; the data on disk is not touched. Returns what the page showed, as plain values. */
"use strict";
var fixtures = require("./adres_fixtures.json");
var A = require("../../site/adres.js");

var PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
var ADDRESS = A.addresses(fixtures.suggest)[0];
var TYPED = "Burg. van de Mortelplein 118a";
// An address outside the core: the town office of Middelburg (a public building), in the region Zeeland.
var OUTSIDE = A.addresses(fixtures.buitenKern.suggest)[0];
var TYPED_OUTSIDE = "Kanaalweg 3 Middelburg";
// The energy label Worker (tools/energielabel) as the app would be set to it; the answers are played here.
var LABEL_WORKER = "https://energielabel.worker.test";
var LABEL_FOUND = { status: 200, body: { status: "gevonden", klasse: "A+", registratiedatum: "2023-06-12", geldigTot: "2033-06-12", gebouw: "Woningbouw" } };

/* A point inside the second parcel of the address, away from the address point itself. */
function insideParcel() {
  var parcel = A.parcels(fixtures.perceel["4489"])[0], ring = parcel.rings[0].slice(0, -1);
  var lon = ring.reduce(function (sum, p) { return sum + p[0]; }, 0) / ring.length, lat = ring.reduce(function (sum, p) { return sum + p[1]; }, 0) / ring.length;
  if (!A.contains(parcel, lon, lat)) throw new Error("het testpunt ligt niet in het perceel");
  return { lon: lon, lat: lat };
}

/* Notices about the test address in the ways sources write one, plus one about the neighbours. */
function addNotices(data) {
  var base = data.berichten[0], spot = insideParcel();
  function notice(id, titel, extra) {
    return Object.assign({}, base, {
      id: id, titel: titel, omschrijving: null, plaats: "", gemeente: "Tilburg", overheid: "Tilburg", publicatie: "Gemeenteblad",
      bron: "officielebekendmakingen", type: "vergunning", soort: null, fase: "Aanvraag", datum: "2026-11-10", klasse: "weggefilterd", score: 0, regio: "kern",
      waarom: "Geen nieuwbouw van woningen en geen ontwikkelsignaal in de bekendmaking.", signalen: [], woningen: null, perceelM2: null,
      locatieSoort: "exact", lat: ADDRESS.lat, lon: ADDRESS.lon, afstandKm: 2.4, reactieTot: null,
      url: "https://zoek.officielebekendmakingen.nl/" + id + ".html", urlTekst: null,
    }, extra || {});
  }
  // A notice about the address outside the core: it belongs in the file of its region, not in the core.
  data.regioTest = notice("test-regio-zeeland", "Aanvraag omgevingsvergunning reguliere procedure Kanaalweg 3, 4337 PA Middelburg",
    { gemeente: "Middelburg", overheid: "Middelburg", regio: "Zeeland", lat: OUTSIDE.lat, lon: OUTSIDE.lon, afstandKm: 102.0 });
  data.berichten = [
    notice("test-adres-zelf", "Aanvraag omgevingsvergunning, Burg. van de Mortelplein 118A, 5037 PL Tilburg"),
    notice("test-adres-zonder", "Besluit omgevingsvergunning, Burgemeester van de Mortelplein 118 te Tilburg", { fase: "Verleend", klasse: "onzeker", waarom: "Sloop, maar de perceelgrootte is niet te bepalen.", datum: "2026-11-03" }),
    notice("test-adres-buren", "Aanvraag omgevingsvergunning, Burgemeester van de Mortelplein 120, 5037PL Tilburg", { lat: ADDRESS.lat + 0.0006, lon: ADDRESS.lon }),
    notice("test-adres-straat", "Kappen van drie bomen, Burgemeester van de Mortelplein Tilburg", { locatieSoort: "benaderd" }),
    notice("test-adres-perceel", "Aanvraag omgevingsvergunning, Ingetekende geometrie", { lat: spot.lat, lon: spot.lon }),
    notice("test-adres-elders", "Aanvraag omgevingsvergunning, Burgemeester van de Mortelplein 118a te Goirle", { gemeente: "Goirle", overheid: "Goirle", lat: 51.5205, lon: 5.0655 }),
    // A fifth notice in the box: the report then treats the box as long (more than four notices), whatever
    // the data of the day holds. Until 25-12-2026 two real notices about this address did that by chance.
    notice("test-adres-besluit", "Besluit op aanvraag omgevingsvergunning, Burgemeester van de Mortelplein 118a, 5037PL Tilburg", { fase: "Verleend", datum: "2026-11-12" }),
  ].concat(data.berichten);
}

/* Notices for the location report, all about the public test address or its parcel; shown in the
   lists (high score), one only behind the switch. Made up, in the forms the sources use. */
var LOCATIES = ["test-locatie-adres", "test-locatie-punt", "test-locatie-benaderd", "test-locatie-gemeente", "test-locatie-weg"];
function addLocations(data) {
  var base = data.berichten[0];
  function notice(id, extra) {
    return Object.assign({}, base, {
      id: id, bron: "officielebekendmakingen", publicatie: "Gemeenteblad", overheid: "Tilburg", gemeente: "Tilburg", regio: "kern", type: "vergunning", soort: null,
      fase: "Aanvraag", datum: data.berichten[0].datum, activiteiten: ["bouwen"], omschrijving: null, reactieTot: null, planId: null, signalen: ["woningbouw"],
      woningen: 12, perceelM2: null, afstandKm: 2.4, url: "https://zoek.officielebekendmakingen.nl/" + id + ".html", urlTekst: null, score: 99, klasse: "ontwikkellocatie",
      waarom: "Proeflocatie: twaalf nieuwe woningen.", locatieSoort: "exact", lat: ADDRESS.lat, lon: ADDRESS.lon,
    }, extra);
  }
  var long = "Proeflocatie. Het bouwen van twaalf woningen met bergingen en een parkeerplaats op het achterterrein, " +
    "het slopen van de bestaande bebouwing en het kappen van twee bomen. Dit is een verzonnen omschrijving voor de test van het locatierapport; " +
    "de app mag haar niet volledig overnemen, alleen een korte samenvatting met een link naar de bron, want de volledige tekst staat daar.";
  data.berichten = [
    notice("test-locatie-adres", { titel: "Proeflocatie: aanvraag omgevingsvergunning, Burgemeester van de Mortelplein 118a, 5037PL Tilburg", plaats: "Burgemeester van de Mortelplein 118a, 5037PL Tilburg", omschrijving: long }),
    notice("test-locatie-punt", { titel: "Proeflocatie: wijziging omgevingsplan, perceel Tilburg Q 4688", plaats: "Perceel Tilburg (TBG01) Q 4688", klasse: "onzeker", score: 40,
      waarom: "Proeflocatie: het aantal woningen is niet te bepalen.", type: "plan", soort: "Omgevingsplan", fase: "Ontwerp" }),
    notice("test-locatie-benaderd", { titel: "Proeflocatie: aanvraag voor woningen aan de Burgemeester van de Mortelplein", plaats: "omgeving Burgemeester van de Mortelplein, Tilburg", locatieSoort: "benaderd",
      lat: ADDRESS.lat + 0.001, lon: ADDRESS.lon, score: 98 }),
    notice("test-locatie-gemeente", { titel: "Proeflocatie: aanvraag voor woningen in Tilburg", plaats: null, locatieSoort: "gemeente", lat: null, lon: null, klasse: "onzeker", score: 30,
      waarom: "Proeflocatie: geen exacte locatie." }),
    notice("test-locatie-weg", { titel: "Proeflocatie: kappen van een boom, Burgemeester van de Mortelplein 118a, 5037PL Tilburg", plaats: "Burgemeester van de Mortelplein 118a, 5037PL Tilburg",
      klasse: "weggefilterd", score: 0, waarom: "Geen nieuwbouw van woningen en geen ontwikkelsignaal in de bekendmaking.", signalen: [], woningen: null }),
  ].concat(data.berichten);
}

/* The data without anything about the test address: nothing that names the square, nothing near it. */
function removeNotices(data) {
  data.berichten = data.berichten.filter(function (item) {
    var near = typeof item.lat === "number" && Math.abs(item.lat - ADDRESS.lat) < 0.003 && Math.abs(item.lon - ADDRESS.lon) < 0.005;
    return !near && !/mortelplein/i.test([item.titel, item.omschrijving, item.plaats].join(" "));
  });
}

function part(url) {
  if (/\/locatieserver\//.test(url)) return "zoeker";
  if (/\/verblijfsobject\/items/.test(url)) return "adresobject";
  if (/\/pand\/items\//.test(url)) return "pand";
  if (/\/brk-kadastrale-kaart\//.test(url)) return "perceel";
  if (/\/kadastralekaart\/wms\//.test(url)) return "kaart";
  if (/\/kadaster\/plu\/wms\//.test(url)) return "bestemming";
  return "onbekend";
}

function answer(url) {
  var which = part(url), params = new URL(url).searchParams, outside = fixtures.buitenKern;
  if (which === "zoeker") return /middelburg/i.test(params.get("q")) ? outside.suggest : fixtures.suggest;
  if (which === "adresobject") return params.get("identificatie") === OUTSIDE.objectId ? outside.vbo : fixtures.vbo;
  if (which === "pand") { var id = url.split("?")[0].split("/").pop(); return fixtures.pand[id] || outside.pand[id]; }
  if (which === "perceel" && params.get("bbox")) {
    // The parcels around a point (a point from a notice): both parcels of the test address.
    return { type: "FeatureCollection", features: fixtures.perceel["4688"].features.concat(fixtures.perceel["4489"].features) };
  }
  if (which === "perceel") return fixtures.perceel[params.get("perceelnummer")] || outside.perceel[params.get("perceelnummer")];
  return null;
}

module.exports = async function (browser, base) {
  var result = {};

  /* `down` lists what does not answer: a part name fails to connect, "name:503" answers with an
     error, "name:404" is not found, "name:raar" answers with a web page, "name:stil" never
     answers. The list can be changed while the page is open. */
  /* `label`: the energy label Worker is set, and answers as `label.antwoord` says at that moment:
     { status, body } or "weg" (no connection). Without `label` the setting is empty. The setting in
     the data the site serves is never used: on the live site it is the real Worker. */
  async function open(width, down, withoutNotices, label, locations) {
    var context = await browser.newContext({ viewport: { width: width, height: 844 }, locale: "nl-NL", timezoneId: "Europe/Amsterdam", serviceWorkers: "block" });
    var page = await context.newPage(), seen = { errors: [], pdok: [], elsewhere: [] };
    page.on("pageerror", function (error) { seen.errors.push(error.message); });
    page.on("console", function (message) {
      // A register that fails on purpose makes the browser log the failed request; that is not an error of the app.
      if (message.type() === "error" && !/Failed to load resource|net::ERR_/.test(message.text())) seen.errors.push(message.text());
    });
    page.on("request", function (request) {
      var url = request.url();
      if (label && url.indexOf(LABEL_WORKER + "/") === 0) { (seen.label = seen.label || []).push({ url: url, method: request.method(), headers: Object.keys(request.headers()).sort(), contentType: request.headers()["content-type"] || null, body: request.postData() }); return; }
      if (url.indexOf(base) !== 0 && !/^(data:|blob:|https:\/\/fonts\.|https:\/\/(api|service)\.pdok\.nl\/)/.test(url)) seen.elsewhere.push(url);
    });
    await page.route(/^https:\/\/fonts\./, function (route) { route.fulfill({ status: 200, contentType: "text/css", body: "" }); });
    await page.route("**/data/berichten.json", async function (route) {
      var data = await (await route.fetch()).json();
      if (withoutNotices) removeNotices(data); else addNotices(data);
      if (locations) addLocations(data);
      seen.regioTest = data.regioTest;
      seen.regios = (data.regios || []).map(function (regio) { return regio.naam; });
      delete data.regioTest;
      seen.servedWorker = data.energielabelWorker;
      data.energielabelWorker = label ? LABEL_WORKER : "";
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
    });
    if (label) {
      await page.route(LABEL_WORKER + "/**", function (route) {
        var answer = label.antwoord;
        if (answer === "weg") return route.abort("connectionfailed");
        // The real Worker allows only the origin of the live site; the test page has another one.
        return route.fulfill({ status: answer.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(answer.body) });
      });
    }
    await page.route("**/data/regio-zeeland.json", async function (route) {
      seen.regionFile = (seen.regionFile || 0) + 1;
      var file = await (await route.fetch()).json();
      if (seen.regioTest) file.berichten = [seen.regioTest].concat(file.berichten);
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(file) });
    });
    await page.route(/^https:\/\/(api|service)\.pdok\.nl\//, function (route) {
      var url = route.request().url(), which = part(url);
      seen.pdok.push({ part: which, url: url });
      if (down.indexOf(which) !== -1) return route.abort("connectionfailed");
      if (down.indexOf(which + ":503") !== -1) return route.fulfill({ status: 503, contentType: "text/plain", body: "Service Unavailable" });
      if (down.indexOf(which + ":stil") !== -1) return undefined; // never answered
      if (down.indexOf(which + ":404") !== -1) return route.fulfill({ status: 404, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: "Not Found" });
      // An answer in a form the app does not know: a web page instead of the plain text.
      if (down.indexOf(which + ":raar") !== -1) return route.fulfill({ status: 200, contentType: "text/html", headers: { "access-control-allow-origin": "*" }, body: "<html><body>Deze dienst is beëindigd.</body></html>" });
      if (which === "kaart") return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
      if (which === "bestemming") return route.fulfill({ status: 200, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: fixtures.plan.mortelplein });
      var body = answer(url);
      return body ? route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) })
        : route.fulfill({ status: 404, contentType: "text/plain", body: "onbekend in de test" });
    });
    await page.goto(base + "/index.html");
    await page.waitForSelector("#list .card");
    return { page: page, seen: seen, context: context };
  }

  async function choose(page, typed) {
    await page.fill("#adres-zoek", typed || TYPED);
    await page.waitForSelector("#adres-suggesties .suggestie");
    await page.click("#adres-suggesties .suggestie");
    await page.waitForFunction(function () { return !document.getElementById("adres-uitkomst").hidden && !document.querySelector("#adres-uitkomst .bezig"); });
  }
  /* The box "Bestemmingsplan en omgevingsplan" as plain values, with the order of its parts. */
  function planBox(page) {
    return page.evaluate(function () {
      var box = document.getElementById("adres-plan");
      return {
        uitkomst: box.getAttribute("data-uitkomst"), text: box.innerText.replace(/\s+/g, " ").trim(),
        parts: [].map.call(box.children, function (node) { return node.className || node.tagName.toLowerCase(); }),
        block: [].map.call(box.querySelectorAll(".planblok > *"), function (node) { return node.className || node.tagName.toLowerCase(); }),
        facts: [].map.call(box.querySelectorAll(".feiten"), function (list) {
          var out = {}; [].forEach.call(list.querySelectorAll("dt"), function (dt) { out[dt.textContent] = dt.nextElementSibling.textContent; }); return out;
        }),
        links: [].map.call(box.querySelectorAll("a"), function (a) { return a.href; }),
        buttons: [].map.call(box.querySelectorAll("button"), function (node) { return node.textContent; }),
        right: Math.round(box.getBoundingClientRect().right),
      };
    });
  }
  function overflow(page) { return page.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; }); }
  function text(page, selector) { return page.$eval(selector, function (node) { return node.innerText.replace(/\s+/g, " ").trim(); }); }
  function facts(page, selector) {
    return page.$$eval(selector + " .feiten", function (lists) {
      return lists.map(function (list) {
        var out = {}, terms = list.querySelectorAll("dt"), values = list.querySelectorAll("dd");
        for (var i = 0; i < terms.length; i++) out[terms[i].textContent] = values[i].textContent;
        return out;
      });
    });
  }
  function notices(page) {
    return page.evaluate(function () {
      var out = { groups: {}, rows: {} };
      document.querySelectorAll("#adres-publicaties > .pubs, #adres-publicaties > details").forEach(function (group) {
        var head = group.querySelector(".day, summary .tags"), name = head ? head.firstChild.textContent : "";
        out.groups[name.replace(/ \(\d+\)$/, "")] = Array.from(group.querySelectorAll(".pub")).map(function (row) { return row.getAttribute("data-id"); });
      });
      document.querySelectorAll("#adres-publicaties .pub").forEach(function (row) {
        var a = row.querySelector("a");
        out.rows[row.getAttribute("data-id")] = {
          meta: row.querySelector(".pub-meta").textContent, titel: row.querySelector(".pub-titel").textContent,
          reden: Array.from(row.querySelectorAll(".pub-reden")).map(function (p) { return p.textContent; }), link: a ? a.href : null, linkText: a ? a.textContent : null,
        };
      });
      return out;
    });
  }

  // --- The narrowest phone, every register answers.
  var session = await open(320, []), page = session.page;
  result.requestsBeforeUse = session.seen.pdok.length;
  result.morningBefore = { count: await page.textContent("#result-count"), cards: await page.$$eval("#list .card", function (nodes) { return nodes.length; }), brief: await page.textContent("#brief-title") };
  await page.click("#tab-adres");
  await page.waitForSelector("#view-adres:not([hidden])");
  result.hash = await page.evaluate(function () { return location.hash; });
  result.views = await page.$$eval("main .view", function (nodes) { return nodes.filter(function (node) { return !node.hidden; }).map(function (node) { return node.id; }); });
  result.tabs = await page.$$eval(".tabs a", function (nodes) {
    return nodes.map(function (node) {
      var range = document.createRange(); range.selectNodeContents(node);
      var tops = Array.from(range.getClientRects()).filter(function (box) { return box.width > 0 && box.height < 20; }).map(function (box) { return Math.round(box.top); });
      var box = node.getBoundingClientRect();
      return { label: node.textContent.trim(), current: node.getAttribute("aria-current"), width: Math.round(box.width), right: Math.round(box.right),
        lines: tops.filter(function (top, i) { return tops.indexOf(top) === i; }).length, textWidth: Math.round(node.scrollWidth) };
    });
  });
  result.emptyOverflow = await overflow(page);
  result.resultHiddenAtStart = await page.$eval("#adres-uitkomst", function (node) { return node.hidden; });

  await page.fill("#adres-zoek", "Bu");
  await page.waitForTimeout(500);
  result.requestsForTwoLetters = session.seen.pdok.length;
  await page.fill("#adres-zoek", TYPED);
  await page.waitForSelector("#adres-suggesties .suggestie");
  result.suggestions = await page.$$eval("#adres-suggesties .suggestie", function (nodes) {
    return nodes.map(function (node) { var box = node.getBoundingClientRect(); return { text: node.textContent, height: Math.round(box.height), right: Math.round(box.right) }; });
  });
  result.suggestOverflow = await overflow(page);
  result.suggestRequest = session.seen.pdok.filter(function (entry) { return entry.part === "zoeker"; }).pop().url;
  await page.click("#adres-suggesties .suggestie");
  await page.waitForFunction(function () { return !document.querySelector("#adres-uitkomst .bezig"); });
  await page.waitForFunction(function () { var image = document.querySelector(".kaartvlak img"); return image && image.complete; });

  result.name = await text(page, "#adres-naam");
  result.sub = await text(page, "#adres-sub");
  result.input = await page.inputValue("#adres-zoek");
  result.bag = (await facts(page, "#adres-bag"))[0];
  result.bagText = await text(page, "#adres-bag");
  result.parcels = await facts(page, "#adres-perceel");
  result.parcelText = await text(page, "#adres-perceel");
  result.parcelWarning = await page.$eval("#adres-perceel .stale", function (node) { return node.textContent; });
  result.warningRightAfterSize = await page.$eval("#adres-perceel", function (box) {
    var lists = box.querySelectorAll(".feiten"), last = lists[lists.length - 1];
    return !!last && last.nextElementSibling === box.querySelector(".stale");
  });
  result.map = await page.$eval(".kaartvlak", function (frame) {
    var image = frame.querySelector("img"), box = frame.getBoundingClientRect(), dot = frame.querySelector(".p-adres"), bar = frame.querySelector(".schaal");
    var shapes = Array.from(frame.querySelectorAll(".p-perceel")).map(function (shape) { var b = shape.getBoundingClientRect(); return b.width > 4 && b.height > 4 && b.left >= box.left - 1 && b.right <= box.right + 1; });
    return { image: !!image && image.naturalWidth > 0, src: image ? image.src : "", width: Math.round(box.width), height: Math.round(box.height), right: Math.round(box.right),
      shapes: shapes, dot: !!dot && dot.getBoundingClientRect().left > box.left && dot.getBoundingClientRect().right < box.right, bar: bar ? bar.textContent : null,
      barInside: !!bar && bar.getBoundingClientRect().right < box.right };
  });
  result.notices = await notices(page);
  result.noticesText = await text(page, "#adres-publicaties");
  result.period = await page.evaluate(function () {
    var box = document.getElementById("adres-publicaties"), line = box.querySelector(".periode");
    return { text: line ? line.textContent : null, first: !!line && box.firstElementChild === line, lines: box.querySelectorAll(".periode").length,
      windows: window.TilburgSignalenGegevens.vensterDagen };
  });
  result.energy = { text: await text(page, "#adres-energie"), links: await page.$$eval("#adres-energie a", function (nodes) { return nodes.map(function (a) { return a.href; }); }) };
  result.plan = await planBox(page);
  result.overflow = await overflow(page);
  result.brokenDates = await page.$$eval("#adres-publicaties .pub-datum", function (nodes) {
    return nodes.filter(function (node) { var tops = Array.from(node.getClientRects()).map(function (box) { return Math.round(box.top); }); return tops.some(function (top) { return top !== tops[0]; }); }).length;
  });
  result.linkHeights = await page.$$eval("#adres-uitkomst .links a", function (nodes) { return nodes.map(function (a) { return Math.round(a.getBoundingClientRect().height); }); });
  result.widest = await page.$$eval("#adres-uitkomst *", function (nodes) { return Math.max.apply(null, nodes.map(function (node) { return Math.round(node.getBoundingClientRect().right); })); });
  result.newTabLinks = await page.$$eval("#adres-uitkomst a", function (nodes) { return nodes.every(function (a) { return a.target === "_blank" && a.rel === "noopener" && /^https:\/\//.test(a.href); }); });
  await page.click("#adres-publicaties details summary");
  result.streetOpenOverflow = await overflow(page);
  result.asked = session.seen.pdok.map(function (entry) { return entry.part; });
  result.askedHosts = session.seen.pdok.map(function (entry) { return new URL(entry.url).host; }).filter(function (host, i, all) { return all.indexOf(host) === i; }).sort();
  result.keys = session.seen.pdok.filter(function (entry) { return /key|token|apikey|authorization/i.test(entry.url); }).length;
  result.elsewhere = session.seen.elsewhere;
  result.servedWorker = session.seen.servedWorker;

  // Back to the morning screen: nothing there has changed.
  await page.click("#tab-berichten");
  await page.waitForSelector("#view-berichten:not([hidden])");
  result.morningAfter = { count: await page.textContent("#result-count"), cards: await page.$$eval("#list .card", function (nodes) { return nodes.length; }), brief: await page.textContent("#brief-title") };
  result.viewsAfter = await page.$$eval("main .view", function (nodes) { return nodes.filter(function (node) { return !node.hidden; }).map(function (node) { return node.id; }); });
  result.errors = session.seen.errors;
  await session.context.close();

  // --- The address search does not connect: a message, and the rest of the tab stays.
  session = await open(390, ["zoeker"]); page = session.page;
  await page.click("#tab-adres");
  await page.fill("#adres-zoek", TYPED);
  await page.waitForSelector("#adres-melding:not([hidden])");
  result.searchDown = { message: await text(page, "#adres-melding"), input: await page.isVisible("#adres-zoek"), heading: await text(page, "#view-adres h2"),
    result: await page.isVisible("#adres-uitkomst"), suggestions: await page.isVisible("#adres-suggesties"), errors: session.seen.errors };
  await session.context.close();

  // --- The building register answers with an error and the cadastre does not connect.
  var down = ["adresobject:503", "perceel", "bestemming"];
  session = await open(390, down); page = session.page;
  await page.click("#tab-adres");
  await choose(page);
  result.registersDown = {
    bag: await text(page, "#adres-bag"), bagRetry: await page.$$eval("#adres-bag button", function (nodes) { return nodes.map(function (node) { return node.textContent; }); }),
    parcel: await text(page, "#adres-perceel"), parcelRetry: await page.$$eval("#adres-perceel button", function (nodes) { return nodes.length; }),
    name: await text(page, "#adres-naam"), notices: await notices(page), noticesText: await text(page, "#adres-publicaties"),
    energy: await text(page, "#adres-energie"), plan: await planBox(page), overflow: await overflow(page),
  };
  down.length = 0; // both registers are back
  await page.click("#adres-bag button");
  await page.waitForSelector("#adres-bag .feiten");
  await page.click("#adres-perceel button");
  await page.waitForSelector("#adres-perceel .feiten");
  await page.click("#adres-plan button");
  await page.waitForSelector('#adres-plan[data-uitkomst="gevonden"]');
  result.afterRetry = { plan: await planBox(page), bag: (await facts(page, "#adres-bag"))[0], parcels: (await facts(page, "#adres-perceel")).length, notices: await notices(page), errors: session.seen.errors };
  await session.context.close();

  // --- Only the building and the background map are missing: what did come is shown.
  session = await open(390, ["pand", "kaart", "bestemming:404"]); page = session.page;
  await page.click("#tab-adres");
  await choose(page);
  await page.waitForFunction(function () { return !document.querySelector(".kaartvlak img"); });
  result.partsDown = {
    bag: (await facts(page, "#adres-bag"))[0], bagText: await text(page, "#adres-bag"),
    shapes: await page.$$eval(".kaartvlak .p-perceel", function (nodes) { return nodes.length; }), mapText: await text(page, ".perceelkaart"), errors: session.seen.errors,
    plan: await planBox(page),
  };
  await session.context.close();

  // --- No notices about the address: the period comes first, then that nothing was found.
  session = await open(320, ["bestemming:raar"], true); page = session.page;
  await page.click("#tab-adres");
  await choose(page);
  await page.waitForSelector("#adres-perceel .feiten");
  result.noNotices = {
    lines: await page.$$eval("#adres-publicaties > *", function (nodes) { return nodes.map(function (node) { return { cls: node.className, text: node.textContent }; }); }),
    rows: await page.$$eval("#adres-publicaties .pub", function (nodes) { return nodes.length; }), overflow: await overflow(page), errors: session.seen.errors,
    plan: await planBox(page),
  };
  await session.context.close();

  // --- An address outside the core, while the app itself shows the core: its notices are found.
  session = await open(320, []); page = session.page;
  await page.click("#tab-adres");
  await choose(page, TYPED_OUTSIDE);
  await page.waitForSelector("#adres-perceel .feiten");
  if (session.seen.regios.indexOf("Zeeland") !== -1) await page.waitForSelector('#adres-publicaties [data-id="test-regio-zeeland"]');
  result.outside = {
    name: await text(page, "#adres-naam"), sub: await text(page, "#adres-sub"), bag: (await facts(page, "#adres-bag"))[0], parcels: await facts(page, "#adres-perceel"),
    notices: await notices(page), overflow: await overflow(page), errors: session.seen.errors,
    regionLine: await page.$eval("#regio-regel", function (node) { return !node.hidden; }),
    pressed: await page.$$eval('#regios .regio[aria-pressed="true"]', function (nodes) { return nodes.length; }),
    searched: await text(page, "#adres-publicaties .bronregel:last-of-type"), regios: session.seen.regios, regionFile: session.seen.regionFile || 0,
  };
  await page.click("#tab-berichten");
  await page.waitForSelector("#view-berichten:not([hidden])");
  result.outside.coreCards = await page.$$eval("#list .card", function (nodes) { return nodes.length; });
  result.outside.coreCount = await page.textContent("#result-count");
  await session.context.close();

  // --- The energy label, with the Worker set (config.json, energielabel_worker). On the narrowest
  // phone: found, no valid label, too many requests (minute and day), and a service that is not there.
  var label = { antwoord: LABEL_FOUND };
  session = await open(320, [], false, label); page = session.page;
  await page.click("#tab-adres");
  async function labelBox(antwoord) {
    label.antwoord = antwoord;
    await choose(page);
    await page.waitForSelector("#adres-energie[data-uitkomst]");
    return page.evaluate(function () {
      var box = document.getElementById("adres-energie"), klasse = box.querySelector(".label-klasse strong"), button = box.querySelector("button");
      return { uitkomst: box.getAttribute("data-uitkomst"), text: box.innerText.replace(/\s+/g, " ").trim(), klasse: klasse ? klasse.textContent : null,
        facts: [].map.call(box.querySelectorAll(".feiten dt"), function (dt) { return [dt.textContent, dt.nextElementSibling.textContent]; }),
        notes: [].map.call(box.querySelectorAll(".bronregel"), function (node) { return node.textContent; }),
        links: [].map.call(box.querySelectorAll("a"), function (a) { return a.href; }), button: button ? button.textContent : null,
        right: Math.round(box.getBoundingClientRect().right), overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
  }
  result.label = { found: await labelBox(LABEL_FOUND) };
  result.label.asked = session.seen.label.slice();
  result.label.today = await page.evaluate(function () { return window.TilburgSignalen.isoDay(new Date()); });
  result.label.none = await labelBox({ status: 404, body: { status: "geen" } });
  result.label.minute = await labelBox({ status: 429, body: { status: "teveel", grens: "minuut" } });
  result.label.day = await labelBox({ status: 429, body: { status: "teveel", grens: "dag" } });
  result.label.fault = await labelBox({ status: 502, body: { status: "onbereikbaar" } });
  result.label.refused = await labelBox({ status: 400, body: { status: "ongeldig", veld: "toevoeging" } });
  result.label.gone = await labelBox("weg");
  // The service is back: the button in the box asks again, without the address being looked up again.
  var before = { label: session.seen.label.length, pdok: session.seen.pdok.length };
  label.antwoord = LABEL_FOUND;
  await page.click("#adres-energie button");
  await page.waitForSelector('#adres-energie[data-uitkomst="gevonden"]');
  result.label.again = { klasse: await page.textContent("#adres-energie .label-klasse strong"), label: session.seen.label.length - before.label, pdok: session.seen.pdok.length - before.pdok };
  result.label.other = { bag: (await facts(page, "#adres-bag")).length, plan: await text(page, "#adres-plan"), notices: await page.$$eval("#adres-publicaties .pub", function (nodes) { return nodes.length; }) };
  result.label.elsewhere = session.seen.elsewhere;
  result.label.errors = session.seen.errors;
  await session.context.close();

  // --- The address report on paper (rapport.js), on a phone in the dark theme: the print view must
  // still be light, show every warning and source of every box, and nothing of the bars or buttons.
  session = await open(390, [], false, { antwoord: LABEL_FOUND }); page = session.page;
  await page.emulateMedia({ colorScheme: "dark" });
  await page.click("#tab-adres");
  result.rapport = { buttonBefore: await page.isVisible("#rapport-afdrukken") };
  await choose(page);
  await page.waitForSelector('#adres-plan[data-uitkomst="gevonden"]');
  await page.waitForSelector('#adres-energie[data-uitkomst="gevonden"]');
  // A box added later, with a warning that is hidden on the screen: the report takes it along by itself.
  await page.evaluate(function () {
    var box = document.createElement("section"); box.className = "vak"; box.id = "test-vak";
    var head = document.createElement("h3"); head.textContent = "Proefvak"; box.appendChild(head);
    var body = document.createElement("div"); body.className = "vak-inhoud";
    var warning = document.createElement("p"); warning.className = "stale"; warning.hidden = true; warning.textContent = "Proefwaarschuwing die op het scherm verborgen is."; body.appendChild(warning);
    var source = document.createElement("p"); source.className = "bronregel"; source.textContent = "Bron: proefbron, opgevraagd op vandaag."; body.appendChild(source);
    var off = document.createElement("p"); off.setAttribute("data-afdruk", "nee"); off.textContent = "Alleen op het scherm."; body.appendChild(off);
    box.appendChild(body); document.getElementById("adres-uitkomst").appendChild(box);
  });
  result.rapport.buttonAfter = await page.isVisible("#rapport-afdrukken");
  result.rapport.explanation = await text(page, "#rapport-uitleg");
  result.rapport.titleBefore = await page.title();
  // window.print() would open the dialog of the browser; here it only counts.
  await page.evaluate(function () { window.__printed = 0; window.print = function () { window.__printed++; }; });
  await page.click("#rapport-afdrukken");
  result.rapport.printed = await page.evaluate(function () { return window.__printed; });
  result.rapport.titleWhilePrinting = await page.title();
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  result.rapport.print = await page.evaluate(function () {
    function shown(node) { var style = getComputedStyle(node), box = node.getBoundingClientRect(); return style.display !== "none" && style.visibility !== "hidden" && box.width > 0 && box.height > 0; }
    function clean(value) { return value.replace(/\s+/g, " ").trim(); }
    var report = document.getElementById("adres-rapport"), live = document.getElementById("adres-uitkomst");
    var reportText = clean(report.innerText);
    var warnings = [].map.call(live.querySelectorAll("section.vak:not([hidden]) .stale, section.vak:not([hidden]) .plan-waarschuwing, section.vak:not([hidden]) .geen-getal, section.vak:not([hidden]) .bronregel, section.vak:not([hidden]) .periode, section.vak:not([hidden]) .dubbel"), function (node) { return clean(node.textContent); });
    var liveLinks = [].map.call(live.querySelectorAll("section.vak:not([hidden]) a[href]"), function (a) { return a.href; });
    var urls = [].map.call(report.querySelectorAll(".rapport-links .rapport-url"), function (node) { return node.textContent; });
    var hiddenInReport = [].filter.call(report.querySelectorAll(".stale, .plan-waarschuwing, .geen-getal, .bronregel, .rapport-bronregel, .rapport-eerst li"), function (node) { return !shown(node); }).length;
    var smallest = Math.min.apply(null, [].map.call(report.querySelectorAll(".stale, .plan-waarschuwing, .geen-getal, .bronregel, .rapport-bronregel, .rapport-eerst li"), function (node) { return parseFloat(getComputedStyle(node).fontSize); }));
    var vakken = [].filter.call(live.querySelectorAll("section.vak"), function (vak) { return !vak.hidden && vak.getAttribute("data-afdruk") !== "nee"; })
      .map(function (vak) { return clean(vak.querySelector("h3").textContent); });
    var body = getComputedStyle(document.body);
    return {
      reportShown: shown(report), tabs: shown(document.querySelector(".tabs")), masthead: shown(document.querySelector(".masthead")), view: shown(document.getElementById("view-adres")),
      buttons: [].filter.call(document.querySelectorAll("button"), shown).length, anchors: report.querySelectorAll("a").length, ids: report.querySelectorAll("[id]").length,
      headings: [].map.call(report.querySelectorAll("h2"), function (node) { return clean(node.textContent); }), vakken: vakken,
      title: clean(report.querySelector("h1").textContent), address: clean(report.querySelector(".rapport-adres").textContent),
      when: clean(report.querySelector(".rapport-tijd").textContent),
      first: [].map.call(report.querySelectorAll(".rapport-eerst li"), function (node) { return clean(node.textContent); }),
      missingWarnings: warnings.filter(function (line) { return reportText.indexOf(line) === -1; }), warningCount: warnings.length,
      missingLinks: liveLinks.filter(function (url) { return urls.indexOf(url) === -1; }), linkCount: urls.length, liveLinkCount: liveLinks.length,
      refs: report.querySelectorAll(".rapport-ref").length,
      hiddenInReport: hiddenInReport, smallestFont: smallest,
      streetRows: [].filter.call(report.querySelectorAll("details .pub"), shown).length,
      sources: [].map.call(report.querySelectorAll(".rapport-bronnen li"), function (node) { return clean(node.textContent); }),
      stands: [].map.call(report.querySelectorAll(".rapport-stand"), function (node) { return clean(node.textContent); }),
      lines: report.querySelectorAll(".rapport-lijn").length,
      // A box stays whole; a long box (many notices) may run over a page, but each notice stays whole.
      unbroken: [].every.call(report.querySelectorAll(".rapport-vak:not(.rapport-lang), .rapport-lang .pub, .rapport-lang li"), function (node) { var style = getComputedStyle(node); return style.breakInside === "avoid" || style.pageBreakInside === "avoid"; }),
      longBoxes: [].map.call(report.querySelectorAll(".rapport-vak.rapport-lang h2"), function (node) { return clean(node.textContent); }),
      background: body.backgroundColor, color: body.color, reportColor: getComputedStyle(report).color,
      onlyScreen: reportText.indexOf("Alleen op het scherm.") !== -1, testBox: reportText.indexOf("Proefwaarschuwing die op het scherm verborgen is.") !== -1,
      liveDetailsOpen: [].filter.call(live.querySelectorAll("details"), function (node) { return node.open; }).length,
    };
  });
  // Printing done: the old title comes back. A change on the screen afterwards throws the copy away.
  await page.evaluate(function () { window.dispatchEvent(new Event("afterprint")); });
  result.rapport.titleAfter = await page.title();
  await page.evaluate(function () { document.getElementById("test-vak").querySelector(".vak-inhoud").appendChild(document.createElement("p")); });
  await page.waitForTimeout(50);
  result.rapport.afterChange = await page.evaluate(function () { var report = document.getElementById("adres-rapport"); return { built: report.classList.contains("klaar"), children: report.children.length }; });
  result.rapport.viewAfterChange = await page.isVisible("#view-adres");
  // Printing through the menu of the browser (no button): beforeprint builds the report again.
  await page.evaluate(function () { window.dispatchEvent(new Event("beforeprint")); });
  result.rapport.viaMenu = await page.evaluate(function () { var report = document.getElementById("adres-rapport"); return { built: report.classList.contains("klaar"), shown: getComputedStyle(report).display !== "none", title: document.title }; });
  await page.evaluate(function () { window.dispatchEvent(new Event("afterprint")); });
  // The other tabs print as before: with the tab "Berichten" open the report stays off paper.
  await page.emulateMedia({ media: "screen", colorScheme: "dark" });
  await page.click("#tab-berichten");
  await page.waitForSelector("#view-berichten:not([hidden])");
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  result.rapport.otherTab = await page.evaluate(function () { return { report: getComputedStyle(document.getElementById("adres-rapport")).display, view: getComputedStyle(document.getElementById("view-berichten")).display, tabs: getComputedStyle(document.querySelector(".tabs")).display }; });
  // The paper itself: A4, as Chromium makes the PDF.
  await page.emulateMedia({ media: "screen", colorScheme: "dark" });
  await page.click("#tab-adres");
  await page.waitForSelector("#view-adres:not([hidden])");
  await page.evaluate(function () { window.dispatchEvent(new Event("beforeprint")); });
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  var pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  result.rapport.pdfPages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (process.env.TILBURG_RAPPORT_PDF) require("fs").writeFileSync(process.env.TILBURG_RAPPORT_PDF, pdf);
  result.rapport.errors = session.seen.errors;
  result.rapport.elsewhere = session.seen.elsewhere;
  await session.context.close();

  // --- The location report: from a card in the lists, the tab "Adres" filled from the notice, and
  // the same report on paper. Four places: an address, only a point, an approximate point, only the
  // municipality; and a notice that is filtered out, behind the switch.
  session = await open(390, [], false, { antwoord: LABEL_FOUND }, true); page = session.page;
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(function () { window.__printed = 0; window.print = function () { window.__printed++; }; });
  result.locatie = {};
  result.locatie.removedHidden = await page.$$eval('.card[data-id="test-locatie-weg"]', function (nodes) { return nodes.length; });
  async function fromCard(id, view, removed) {
    await page.emulateMedia({ media: "screen", colorScheme: "dark" });
    await page.click("#tab-berichten");
    await page.waitForSelector("#view-berichten:not([hidden])");
    await page.click("#tile-" + view);
    // Every made-up notice has "Proeflocatie" in its title: the search shows them whatever their rank.
    if ((await page.inputValue("#zoek")) !== "Proeflocatie") await page.fill("#zoek", "Proeflocatie");
    if (removed && !(await page.isChecked("#toon-weg"))) await page.check("#toon-weg");
    var card = (removed ? "#removed" : "#list") + ' .card[data-id="' + id + '"]';
    await page.waitForSelector(card);
    await page.click(card + " summary");
    await page.click(card + " .rapport-locatie");
    await page.waitForSelector("#view-adres:not([hidden])");
    await page.waitForFunction(function () { return !document.querySelector("#adres-uitkomst .bezig"); });
    await page.waitForFunction(function () { var image = document.querySelector(".kaartvlak img"); return !image || image.complete; });
    var screen = await page.evaluate(function () {
      function clean(value) { return value.replace(/\s+/g, " ").trim(); }
      var u = document.getElementById("adres-uitkomst"), box = document.getElementById("adres-bekendmaking"), facts = {};
      [].forEach.call(box.querySelectorAll(".feiten dt"), function (dt) { facts[dt.textContent] = dt.nextElementSibling.textContent; });
      return {
        rapport: u.getAttribute("data-rapport"), hash: location.hash, input: document.getElementById("adres-zoek").value,
        vakken: [].filter.call(u.querySelectorAll("section.vak"), function (vak) { return !vak.hidden; }).map(function (vak) { return clean(vak.querySelector("h3").textContent); }),
        name: clean(document.getElementById("adres-naam").textContent), sub: clean(document.getElementById("adres-sub").textContent),
        title: clean(box.querySelector(".pub-titel").textContent), facts: facts, text: clean(box.innerText),
        warnings: [].map.call(box.querySelectorAll(".stale"), function (node) { return clean(node.textContent); }),
        notes: [].map.call(box.querySelectorAll(".bronregel"), function (node) { return clean(node.textContent); }),
        summary: (box.querySelector(".samenvatting") || { textContent: "" }).textContent,
        links: [].map.call(box.querySelectorAll("a"), function (a) { return a.href; }),
        failed: u.querySelectorAll(".vak-inhoud > button").length, overflow: document.documentElement.scrollWidth - window.innerWidth,
        parcelNote: [].map.call(document.querySelectorAll("#adres-perceel .stale, #adres-perceel .bronregel"), function (node) { return clean(node.textContent); }),
        plan: document.getElementById("adres-plan").getAttribute("data-uitkomst"),
      };
    });
    await page.click("#rapport-afdrukken");
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    var paper = await page.evaluate(function () {
      function clean(value) { return value.replace(/\s+/g, " ").trim(); }
      function shown(node) { var style = getComputedStyle(node), box = node.getBoundingClientRect(); return style.display !== "none" && box.width > 0 && box.height > 0; }
      var report = document.getElementById("adres-rapport"), u = document.getElementById("adres-uitkomst"), text = clean(report.innerText);
      var live = [].filter.call(u.querySelectorAll("section.vak"), function (vak) { return !vak.hidden; });
      var lines = [];
      live.forEach(function (vak) { [].forEach.call(vak.querySelectorAll(".stale, .plan-waarschuwing, .geen-getal, .bronregel, .periode"), function (node) { lines.push(clean(node.textContent)); }); });
      return {
        h1: clean(report.querySelector("h1").textContent), headings: [].map.call(report.querySelectorAll("h2"), function (node) { return clean(node.textContent); }),
        first: [].map.call(report.querySelectorAll(".rapport-eerst li"), function (node) { return clean(node.textContent); }),
        missing: lines.filter(function (line) { return text.indexOf(line) === -1; }), lines: lines.length,
        hidden: [].filter.call(report.querySelectorAll(".stale, .bronregel, .rapport-bronregel, .rapport-eerst li"), function (node) { return !shown(node); }).length,
        sources: [].map.call(report.querySelectorAll(".rapport-bronnen li"), function (node) { return clean(node.textContent); }),
        urls: [].map.call(report.querySelectorAll(".rapport-url"), function (node) { return node.textContent; }), title: document.title,
        shown: shown(report), tabs: shown(document.querySelector(".tabs")),
      };
    });
    return { screen: screen, paper: paper };
  }
  result.locatie.adres = await fromCard("test-locatie-adres", "ranglijst");
  var locationPdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
  result.locatie.adres.pdfPages = (locationPdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (process.env.TILBURG_LOCATIE_PDF) require("fs").writeFileSync(process.env.TILBURG_LOCATIE_PDF, locationPdf);
  await page.evaluate(function () { window.dispatchEvent(new Event("afterprint")); });
  result.locatie.punt = await fromCard("test-locatie-punt", "onzeker");
  result.locatie.benaderd = await fromCard("test-locatie-benaderd", "ranglijst");
  result.locatie.gemeente = await fromCard("test-locatie-gemeente", "onzeker");
  result.locatie.weg = await fromCard("test-locatie-weg", "ranglijst", true);
  // A typed address afterwards: the box of the notice is gone again, and the report is an address report.
  await page.emulateMedia({ media: "screen", colorScheme: "dark" });
  await choose(page);
  result.locatie.daarna = await page.evaluate(function () {
    var u = document.getElementById("adres-uitkomst");
    return { rapport: u.getAttribute("data-rapport"), notice: !document.getElementById("vak-bekendmaking").hidden,
      vakken: [].filter.call(u.querySelectorAll("section.vak"), function (vak) { return !vak.hidden; }).length };
  });
  result.locatie.printed = await page.evaluate(function () { return window.__printed; });
  result.locatie.errors = session.seen.errors;
  result.locatie.elsewhere = session.seen.elsewhere;
  await session.context.close();

  // --- The address search accepts the request and then stays silent: the app stops waiting.
  session = await open(390, ["zoeker:stil"]); page = session.page;
  await page.click("#tab-adres");
  await page.fill("#adres-zoek", TYPED);
  var started = Date.now();
  await page.waitForSelector("#adres-melding:not([hidden])", { timeout: 30000 });
  result.searchSilent = { message: await text(page, "#adres-melding"), seconds: (Date.now() - started) / 1000, errors: session.seen.errors };
  await session.context.close();

  return result;
};

/* For verversen_smoke.js: the same played-back registers and the same notices about the test address. */
module.exports.typed = TYPED;
module.exports.addNotices = addNotices;
module.exports.pdok = function (page, seen) {
  return page.route(/^https:\/\/(api|service)\.pdok\.nl\//, function (route) {
    var url = route.request().url(), which = part(url);
    seen.push(which);
    if (which === "kaart") return route.fulfill({ status: 200, contentType: "image/png", body: PNG });
    if (which === "bestemming") return route.fulfill({ status: 200, contentType: "text/plain", headers: { "access-control-allow-origin": "*" }, body: fixtures.plan.mortelplein });
    var body = answer(url);
    return body ? route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) })
      : route.fulfill({ status: 404, contentType: "text/plain", body: "onbekend in de test" });
  });
};
