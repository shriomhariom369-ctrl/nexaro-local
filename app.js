(() => {
  const C = window.NEXARO, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const S = window.NXScene, rupees = n => "₹" + Math.round(n).toLocaleString("en-IN");

  $$("[data-brand]").forEach(e => e.textContent = C.brandName);
  $$("[data-arattai]").forEach(a => {
    a.href = C.arattaiChatUrl;
    a.addEventListener("click", () => S.once("All_Night_Dance"));
  });
  $$("[data-slots]").forEach(e => e.textContent = C.freeSlotsRemaining);
  $$("[data-percent]").forEach(e => e.textContent = C.feePercentage);
  $("[data-hours]").textContent = C.businessHours;
  if (C.arattaiChannelUrl) { $("#channel").href = C.arattaiChannelUrl; $("#channel").hidden = false; }

  const income = $("#income");
  function calc() {
    const daily = +income.value, fee = daily * C.feePercentage / 100;
    $("#incomeOut").textContent = rupees(daily);
    $("#feeDay").textContent = rupees(fee);
    $("#feeWeek").textContent = rupees(fee * C.daysPerWeek);
    $("#feeMonth").textContent = rupees(fee * C.daysPerMonth);
  }
  income.addEventListener("input", calc); calc();

  const hit = $(".character-hit"), wave = () => S.once("Agree_Gesture");
  hit.addEventListener("click", wave); hit.addEventListener("pointerenter", wave);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lenis;
  if (window.Lenis && !still) lenis = new Lenis();

  const dialog = $("#pay"), link = "upi://pay?pa=" + encodeURIComponent(C.upiId).replace("%40", "@") +
    "&pn=" + encodeURIComponent(C.brandName) + "&cu=INR";
  dialog.setAttribute("data-lenis-prevent", "");
  $("#upiText").textContent = C.upiId;
  $("#upiLink").href = link;
  $("#openPay").addEventListener("click", () => {
    if (window.QRCode && !$("#qr").firstChild) new QRCode($("#qr"), { text: link, width: 200, height: 200 });
    dialog.showModal();
    if (lenis) lenis.stop();
  });
  dialog.addEventListener("close", () => lenis && lenis.start());
  $("#copyUpi").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText(C.upiId); e.target.textContent = "Copied"; }
    catch { e.target.textContent = "Long-press the ID to copy"; }
  });

  if (!window.gsap || !window.ScrollTrigger) {
    $$(".card").forEach(c => c.classList.add("live"));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  if (lenis) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
      e.preventDefault(); lenis.scrollTo(a.getAttribute("href"));
    }));
  }

  // Animation and character brightness for each section
  const looks = { hero: ["Alert", 1], work: ["Alert", .2], how: ["Walking", .5], calc: ["Alert", .2], cta: ["You_Groove", .8] };
  Object.entries(looks).forEach(([id, [clip, glow]]) => ScrollTrigger.create({
    trigger: "#" + id, start: "top center", end: "bottom center",
    onToggle: s => { if (s.isActive) { S.base(clip); $("#scene").style.opacity = glow; } }
  }));

  let idle;
  ScrollTrigger.create({
    trigger: "#how", start: "top center", end: "bottom center",
    onUpdate: s => {
      S.base(Math.abs(s.getVelocity()) > 1200 ? "Running" : "Walking");
      clearTimeout(idle);
      idle = setTimeout(() => s.isActive && S.base("Walking"), 200);
    }
  });

  $$(".card").forEach(card => ScrollTrigger.create({
    trigger: card, start: "top 70%", once: true, onEnter: () => card.classList.add("live")
  }));

  if (still) return;
  const brush = $(".brush path"), len = brush.getTotalLength();
  gsap.fromTo(brush, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.out" });
  gsap.fromTo(".timeline svg", { clipPath: "inset(0 0 100% 0)" }, {
    clipPath: "inset(0 0 0% 0)", ease: "none",
    scrollTrigger: { trigger: ".timeline", start: "top 70%", end: "bottom 60%", scrub: true }
  });
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
