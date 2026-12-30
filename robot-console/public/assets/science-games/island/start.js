const $ = id => document.getElementById(id);
const pics = {};
let gaming = false;
let pages = [];
const requestedGame = new URLSearchParams(location.search).get('game');
