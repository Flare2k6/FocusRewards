/* Reuse the same accessible story markup on the homepage, parent page and app. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
const figure=home.match(/        <figure class="parent-story"[\s\S]*?<\/figure>/)[0].trim();
const pageFigure=figure.replaceAll('src="assets/','src="../assets/');
const page=`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="A supportive family focus routine: shared progress, family-set goals and parent-approved rewards.">
<title>FocusRewards for Parents | A little trust. A shared goal.</title>
<link rel="stylesheet" href="../style.css"><link rel="stylesheet" href="../parent-support.css"><link rel="stylesheet" href="../focus-atmosphere.css"><script defer src="../parent-support.js"></script></head>
<body><a class="parent-story-skip" href="#parent-content">Skip to parent story</a>
<header class="site-header"><a class="brand" href="../index.html" aria-label="FocusRewards home"><span class="brand-mark" aria-hidden="true">&#9733;</span><span>FocusRewards</span></a><nav aria-label="Parent page navigation"><a class="button secondary" href="demo.html">Try the family preview</a></nav></header>
<main class="parent-story-page" id="parent-content"><p class="section-label">For parents</p><h1>Room to focus. Reasons to smile.</h1>
<p class="parent-story-intro">Agree on a goal, give your child space, and make time to celebrate progress. FocusRewards explores a calmer routine built around shared expectations and rewards you choose together.</p>
${pageFigure}
<div class="parent-story-steps">
<article><h2>Agree on what counts</h2><p>Choose focus goals, a star rate and a daily cap together. Keep the rules understandable before a session begins.</p></article>
<article><h2>Review a shared summary</h2><p>The concept centers on completed sessions and earned stars. The film illustrates a check-in, with no camera feed, location map or live activity view.</p></article>
<article><h2>Make the reward meaningful</h2><p>Children request rewards; parents review them. Family movie night is a sample reward that creates a moment together.</p></article>
</div><p class="parent-story-intro">The interactive preview stores sample progress in this browser. Switching roles demonstrates the reward flow on one device; it does not create a secure parent account or sync across devices.</p>
<div class="hero-actions"><a class="button primary" href="demo.html">Try the reward flow</a><a class="button secondary" href="../index.html#parent">Back to parent overview</a></div></main></body></html>\n`;
fs.writeFileSync(path.join(root,'pages/parents.html'),page);
let demo=fs.readFileSync(path.join(root,'pages/demo.html'),'utf8');
if(demo.includes('<parent-support-story>')) {
  demo=demo.replace(/<figure class="parent-story"[\s\S]*?<\/figure>/,pageFigure);
  fs.writeFileSync(path.join(root,'pages/demo.html'),demo);
} else {
  const marker='    <footer class="app-footer">';
  const close=demo.lastIndexOf('    </section>',demo.indexOf(marker));
  demo=demo.slice(0,close)+pageFigure+'\n'+demo.slice(close);
  fs.writeFileSync(path.join(root,'pages/demo.html'),demo);
}
console.log('Parent page and app story generated.');
