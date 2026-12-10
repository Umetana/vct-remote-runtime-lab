import './lib/vct_sdk.js';

const sdk = window.VCT_SDK;
if (typeof sdk?.normalize !== 'function') throw new Error('VCT SDKを初期化できませんでした');

export const sdkVersion = sdk.VERSION;
const sampleImageUrl = new URL('./assets/sample.png', import.meta.url);
const sampleSoundUrl = new URL('./assets/sample.wav', import.meta.url);
let sampleAudio;

function textMarkup(value) {
  const template = document.createElement('template');
  template.innerHTML = typeof value === 'string' ? value : '';
  const safe = document.createElement('template');
  // 正規化に渡すHTMLはテキスト・改行・絵文字の代替テキストに限定する。
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      if (['SCRIPT', 'STYLE', 'IFRAME'].includes(node.tagName)) return NodeFilter.FILTER_REJECT;
      return ['IMG', 'BR'].includes(node.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      safe.content.append(node.textContent);
    } else {
      const element = document.createElement(node.tagName);
      if (node.tagName === 'IMG') element.alt = node.alt;
      safe.content.append(element);
    }
  }
  return safe.innerHTML;
}

export function formatComment(raw) {
  const data = raw?.data;
  if (!data || typeof data !== 'object') return null;
  const source = [data.comment, data.text, data.message, data.body].find(
    (value) => typeof value === 'string' && value.trim()
  );
  const parsed = sdk.normalize({
    ...raw,
    data: {
      ...data,
      comment: textMarkup(source),
      text: '',
      message: '',
      body: '',
      translated: textMarkup(data.translated)
    }
  });
  return {
    name: data.displayName || data.name ? parsed.user.displayName : '',
    message: parsed.message.parts.map((part) => part.type === 'emoji' ? part.alt : part.content).join('').trim()
  };
}

export function entryAnimation() {
  return {
    keyframes: [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    duration: 260
  };
}

export function showSampleAssets(row, status) {
  sampleAudio?.pause();
  const audio = new Audio(sampleSoundUrl.href);
  sampleAudio = audio;
  audio.volume = 0.4;
  const image = new Image();
  image.className = 'comment__sample-image';
  image.alt = '検証用画像';
  let imageStatus = '取得中';
  let soundStatus = '再生待ち';

  // 連続操作では直近のテストの結果をパネルに表示する。
  const report = () => {
    if (sampleAudio === audio) status.textContent = `画像 ${imageStatus} / 効果音 ${soundStatus}`;
  };
  image.onload = () => {
    row.prepend(image);
    imageStatus = '表示済み';
    report();
  };
  image.onerror = () => {
    imageStatus = '取得失敗';
    report();
  };
  report();
  image.src = sampleImageUrl.href;
  audio.play().then(
    () => { soundStatus = '再生開始'; report(); },
    () => { soundStatus = '再生不可'; report(); }
  );
}
