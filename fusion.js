// Credits and released films from the FUSION UGC group portfolio, Leeds 2026.
const studio = 'https://yllld8848lilyang.github.io/UGC-PROFILE/';
const share = 'https://claude.ai/artifact/Jkwect5QnkwtGAV713yPa8';
const films = [
  ['adapter', 'Philips 旅行转换插头', '问题解决', 'Yang Li'],
  ['biskery-visit', 'The Biskery 探店', '到店体验', 'Yang Li'],
  ['biskery-ai', 'A Little Taste of Home', 'AI 广告 · 38 秒', 'Yang Li'],
  ['magsafe', 'MagSafe 三脚架', '产品演示', 'Emily'],
  ['too-good-to-go', 'Too Good To Go 惊喜袋', '开箱体验', 'mini'],
  ['chinese-laundry', 'Chinese Laundry 穿搭', '产品演示', 'mini']
];
const process = [
  ['char-girl', '女主角', '绿外套、黄围巾。我先用文字生成女主角的多角度设定图，让她在家里和店外都穿着同一身衣服。'],
  ['char-gran', '祖母', '我把祖母的正面、侧面、背面和面部特写放在一张图上，逐镜检查她的脸型、眼镜和发色。'],
  ['char-memory', '童年回忆', '小女孩和祖母一起烤饼干。长大后，她把这段回忆印在饼干上，寄回家。'],
  ['libtv-canvas', '分镜与剪辑', '我在 LibTV 里把角色图、场景和视频片段逐镜排开。遇到人物变样或动作接不上的地方，就单独重做那一镜。']
];
const art = id => {
  const name = 'fusion-' + id;
  return './art/' + name + '.jpg';
};
const external = 'target="_blank" rel="noopener noreferrer"';
const arrow = '<svg aria-hidden="true"><use href="#up"/></svg>';

function film([id, title, type, creator]) {
  return `<a class="film" href="${studio}v/${id}.mp4" ${external} aria-label="在新标签页观看《${title}》，${type}，${creator}">
    <span class="still"><img src="${art('poster-' + id)}" alt=""><span>观看原片 ${arrow}</span></span>
    <b>${title}</b><small>${type} · ${creator}</small>
  </a>`;
}

export function fusionPage() {
  return `<article class="fusion">
    <div class="studio">
      <img width="70" height="70" src="${art('logo')}" alt="">
      <div><h2 id="paperTitle" tabindex="-1">FUSION</h2><span>UGC &amp; Creative Studio　·　Leeds, UK　/　2026</span></div>
    </div>
    <p>在利兹大学，我和三位同学组建了 FUSION。我出镜并剪辑了 Philips 转换插头短片，还为烘焙店 The Biskery 拍了探店短片，制作了 AI 广告。</p>
    <div class="film-filter" role="group" aria-label="筛选短片">
      <button aria-pressed="true" data-selection="all">全部短片 <b>6</b></button>
      <button aria-pressed="false" data-selection="mine">我的作品 <b>3</b></button>
    </div>
    <div class="film-leads">
      ${films.slice(0,2).map(film).join('')}
      <div class="wide-film">
        ${film(films[2])}
        <blockquote>“I really love the AI video, it made me a bit emotional!”
          <cite>The Biskery 店长</cite>
        </blockquote>
      </div>
    </div>
    <div class="film-crew">${films.slice(3).map(film).join('')}</div>
    <section>
      <h3>01　Philips 旅行转换插头</h3>
      <p>「为什么我的插头又插不进去？」我把这句抱怨放在封面上。片子里，我在校园、旅途和家里遇到不同的插座，用同一个转换插头给电脑、美发工具和充电宝供电。</p>
      <dl class="insights">
        <div><dt>播放次数</dt><dd>48,622</dd></div>
        <div><dt>观看人数</dt><dd>34,472</dd></div>
        <div><dt>非粉丝占比</dt><dd>89.7%</dd></div>
        <div><dt>18–34 岁观众</dt><dd>约 84%</dd></div>
      </dl>
      <details><summary>查看 Instagram Reels 数据原图 · 2026 年 11 月</summary>
        <div class="metric-shots">
          <img loading="lazy" src="${art('shot-metrics-overview')}" alt="播放走势，平均观看 9 秒，新增关注 51">
          <img loading="lazy" src="${art('shot-metrics-audience')}" alt="18 至 24 岁观众占 47.4%，25 至 34 岁占 36.8%">
        </div>
      </details>
    </section>
    <section>
      <h3>02　The Biskery · 同一块饼干，两支短片</h3>
      <p>在店里，我把自己的照片印到一块饼干上，拍下整个过程。店长看完探店短片后说，短短几个镜头就能让人看明白店里做什么、怎么做，节奏轻快又有活力。</p>
      <p>拍广告时，我想换个角度。收到饼干的人会想起什么？在《A Little Taste of Home》里，祖母拆开礼盒，看到了她和孙女一起烘焙的那一天。</p>
      <div class="making">
        <div class="process-picker" role="group" aria-label="切换制作稿">
          ${process.map(([id, label], i) => `<button aria-pressed="${i===0}" data-step="${i}"><img loading="lazy" src="${art(id)}" alt="">${label}</button>`).join('')}
        </div>
        <figure aria-live="polite"><img loading="lazy" src="${art(process[0][0])}" alt="${process[0][1]}"><figcaption>${process[0][2]}</figcaption></figure>
      </div>
      <h4>四版剪到 38 秒</h4>
      <p>第一批分镜里，饼干大得像一张饼。我翻出探店时拍的素材，对照实物调整饼干的大小，也把制作顺序改回店里的做法，先烤好、铺上白色糖霜，再印照片。最后一版用上了店铺真实的标志和网址。</p>
      <small>制作工具　Claude · ChatGPT · LibTV · Seedream 5.5 · Seedance</small>
    </section>
    <section class="crew">
      <img loading="lazy" src="${art('team-group')}" alt="FUSION 在利兹的合影，左起 mini、Yang Li、Emily 和 Mahak">
      <div><h3>03　FUSION 四人小组</h3>
      <p>我们自己联络品牌、策划、拍摄和发布。我还用 AI 辅助设计了 FUSION 的标志，写了 Instagram 账号简介。</p>
      <ul><li><b>Yang Li（我）</b>品牌联络、出镜、剪辑、AI 制作</li>
      <li><b>mini</b>品牌联络、出镜、剪辑</li>
      <li><b>Emily</b>出镜、剪辑</li>
      <li><b>Mahak</b>组长、品牌联络、社媒发布</li></ul></div>
    </section>
    <div class="linkbar">
      <a href="${share}" ${external}>英文作品集 ${arrow}</a>
      <a href="https://www.instagram.com/fusionugc/" ${external}>@fusionugc ${arrow}</a>
      <a href="https://github.com/yllld8848Lilyang/UGC-PROFILE" ${external}>小组作品仓库 ${arrow}</a>
    </div>
  </article>`;
}

export function bindFusion(contents) {
  const root = contents.querySelector('.fusion');
  const crew = root.querySelector('.film-crew');
  const preview = root.querySelector('.making figure');
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    for (const item of button.parentElement.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    if (button.dataset.selection) {
      crew.hidden = button.dataset.selection === 'mine';
    } else {
      const [id, label, caption] = process[button.dataset.step];
      const image = preview.querySelector('img');
      image.src = art(id);
      image.alt = label;
      preview.querySelector('figcaption').textContent = caption;
    }
  });
}
