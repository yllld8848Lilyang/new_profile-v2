import { fusionPage, bindFusion } from './fusion.js';

// 摘自「前期参考/素材核对/data.js」。样板独立运行，只收录可公开的描述和作品链接。
const works = {
  biskery: {
    title: 'The Biskery', role: '品牌合作与 AI 广告制作', time: '2026',
    tagline: '把一张照片印在饼干上，寄给家人',
    alt: 'The Biskery 短片中的定制饼干礼盒',
    body: [
      '在利兹的烘焙店 The Biskery，我发现店里可以把照片印在饼干上。这个细节成了短片《A Little Taste of Home》的起点。',
      '我用到店拍摄的照片还原店面、烤箱和印制过程，再用 LibTV 和 Seedance 制作动画。我把实地探店和 AI 广告两条短片都交给了店方。'
    ],
    links: [['在飞书看广告初剪', 'https://tcnpfwyj6tq8.feishu.cn/file/IdW7bKgs5oAbxdxpyBEc3G3HnEe']]
  },
  luozi: {
    title: '《落子》', role: 'AI 漫剧创作与剪辑', time: '2026',
    tagline: '一场以「七子局」为线索的古风漫剧',
    alt: '《落子》第一集的宴席镜头',
    body: [
      '沈知微身陷权谋之争。我用「七子局」串起整季故事，让观众跟着她的每次选择，重新判断谁在掌控局面。',
      '我把剧本拆成一个个镜头，逐一制作 AI 画面，再用剪映调整转场和反转的节奏。'
    ],
    links: [['在飞书看第一集节选', 'https://tcnpfwyj6tq8.feishu.cn/file/DCJ6bVuXCoJSurx1DdxcP3IYnHb']]
  },
  fusion: {
    title: 'FUSION · UGC 短片作品集',
    tagline: '6 支品牌短片、Instagram 数据与 AI 广告幕后'
  },
  insightloop: {
    title: 'InsightLoop', role: '产品设计与开发',
    tagline: '从一份问卷追到团队最常遇到的问题',
    alt: 'InsightLoop 问卷助手的公开演示界面',
    body: [
      '在无忧传媒收集「小U同学」的使用反馈时，我发现编导和设计师的意见散在聊天记录和文档里，很难看清哪些问题反复出现。',
      '我独立设计并开发了问卷助手。设定调研对象和目标后，先由人审阅候选题目，再按团队和主题查看答卷。公开原型用模拟数据演示。'
    ],
    links: [
      ['体验问卷原型', 'https://yllld8848lilyang.github.io/Small-U-Feedback-Assistant/'],
      ['在飞书打开演示', 'https://tcnpfwyj6tq8.feishu.cn/file/A1Z3b6vT3osRtFxw9uycXfhVn1g']
    ]
  },
  house: {
    title: '灵感小屋', role: '交互设计与开发', time: '2026',
    tagline: '把攒下的截图和点子装进扭蛋机',
    alt: '灵感小屋里的示例灵感列表',
    body: [
      '存下一个点子很容易，难的是以后还会想起它。我把分类做成一排扭蛋机，每放入一段文字或一张截图，机器里就多一颗纸球。',
      '有明确目标时，可以用标签和搜索找回记录。没有方向时，随手扭一颗，看看过去的自己留下了什么。'
    ],
    links: [
      ['去扭一颗灵感', 'https://yllld8848lilyang.github.io/inspiration-house/'],
      ['在飞书打开演示', 'https://tcnpfwyj6tq8.feishu.cn/file/VECObuQomoqe8cxojOUcbliRnud']
    ]
  },
  piano: {
    title: '圣诞钢琴日历树', role: '网页交互设计与开发', time: '2026',
    tagline: '用手势点亮树上的彩球，打开日历',
    body: [
      '我把圣诞倒数日历做成了一棵能用手势控制的树。跟着提示弯曲手指，同色的琴键和彩球就会一起亮起，每完成一句就能打开一天的惊喜。',
      '没开摄像头时，访客也可以用鼠标聚拢星光、点击琴键。替换照片和祝福，就能让同一棵树装下不同人的回忆。'
    ]
  },
  didi: {
    title: '滴滴出行', role: '产品用户运营实习生', time: '2025.12–2026.05',
    tagline: '给不同充电习惯的车主设计春节券包',
    body: [
      '在小桔充电的春节活动中，我根据车主的充电习惯设计不同的券包，也负责首页推荐策略。',
      '活动结束后，我用 SQL 按人群分析活动效果，把发现整理成报告，供后续活动参考。'
    ]
  },
  zeekr: {
    title: '极氪', role: '用户活动运营实习生', time: '2025.09–2025.12',
    tagline: '从线下车主活动到社区里的用车分享',
    alt: '同集团领克品牌的「秋日新车主之夜」现场',
    body: [
      '我参与极氪车主活动和社区运营，也协助组织了同集团领克品牌的「秋日新车主之夜」。我们通过品牌 App、车主群和社交平台招募车主。',
      '活动结束后，我用积分和勋章鼓励车主在社区分享体验。'
    ]
  },
  wuyou: {
    title: '无忧传媒', role: 'AI 产品运营实习生', time: '2025.03–2025.09',
    tagline: '从编导和设计师的日常工作里找改进方向',
    body: [
      '我通过问卷和访谈，了解编导、设计师怎样用公司的 AI 工具「小U同学」写脚本、做海报。',
      '我把反馈归纳成产品改进建议，并参与上线前的功能测试。这次调研也促使我独立开发了问卷助手 InsightLoop。'
    ]
  },
  xingyao: {
    title: '星耀集团', role: '电商新媒体运营实习生', time: '2024.06–2024.12',
    tagline: '从车载坐垫的使用场景出发拍短视频',
    body: [
      '我为集团旗下「汇友」品牌制作电商和小红书短视频。拍车载坐垫时，我从日常使用场景入手，规划镜头、撰写脚本，也负责出镜、拍摄和剪辑。',
      '我按产品和节日安排发布日历，并联系内容创作者开展合作。'
    ]
  },
  rush: {
    title: '热石户外', role: '用户内容与产品运营实习生', time: '2023.08–2023.12',
    tagline: '让旅行者用自己的笔记介绍一条路线',
    alt: '热石户外的盐湖旅行活动',
    body: [
      '为了让参加过活动的人继续分享旅途，我用代金券鼓励大家带上 #RushOutdoor 发布笔记。',
      '我还重写了线路介绍，围绕行程和装备策划主题活动。原先报名较少的线路，报名人数也有了回升。'
    ],
    extra: {
      title: '视觉与视频创作',
      body: '在旅行短片《跟着 Rush 旅行》里，我用镜头串起一次户外体验。做活动海报时，我把同样的故事凝练成一张图。'
    }
  },
  yunshiji: {
    title: '孕食记与校青年融媒体中心', role: '三创赛团队负责人', time: '2023.08–2024.06',
    tagline: '孕期饮食小程序原型与校园报道',
    body: [
      '在全国大学生电子商务「三创赛」中，我带队做了「孕食记」。我们围绕孕期饮食需求开展问卷调研，把结果写进项目书，做出可演示的小程序原型。项目获得省级三等奖。'
    ],
    extra: {
      title: '校青年融媒体中心',
      body: '2022.09–2025.06，我担任浙江水利水电学院校青年融媒体中心主任，和团队一起做校园活动报道、编辑公众号推文。'
    }
  }
};

const internships = ['didi', 'zeekr', 'wuyou', 'xingyao', 'rush'];
const sections = [
  ['影像与视觉', ['biskery', 'luozi', 'fusion']],
  ['AI 工具与交互', ['insightloop', 'house', 'piano']],
  ['运营实习', internships],
  ['校园经历', ['yunshiji']]
];
const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
const heading = text => `<h2 id="paperTitle" tabindex="-1">${text}</h2>`;
const row = (id, title, detail) => `
  <button class="row" data-page="${id}">
    <span><b>${title}</b><small>${detail}</small></span>${arrow}
  </button>`;

function catalog() {
  return heading('作品目录') + sections.map(([section, ids]) =>
    `<h3>${section}</h3>` + ids.map(id => row(id, works[id].title, works[id].tagline)).join('')
  ).join('');
}

function resume() {
  return heading('杨莉 · Lily Yang') + `
    <p>来自杭州，现就读于英国利兹大学。我做用户运营，也自己开发交互工具、拍摄品牌短片。</p>
    <h3>教育背景</h3>
    <p><b>利兹大学</b>　国际市场营销管理硕士<br>2026–2027 · 在读</p>
    <p><b>浙江水利水电学院</b>　人力资源管理学士<br>2022–2026 · 专业前 5%</p>
    <h3>实习经历</h3>` + internships.map(id => {
      const { title, role, time } = works[id];
      return row(id, title, `${role} · ${time}`);
    }).join('') + `
    <h3>项目与校园经历</h3>` +
    row('insightloop', 'InsightLoop', '独立设计与开发问卷助手') +
    row('fusion', works.fusion.title, '品牌联络、出镜、剪辑与 AI 广告制作') +
    row('biskery', 'The Biskery', '品牌合作、探店短片与 AI 广告') +
    row('yunshiji', works.yunshiji.title, '三创赛团队负责人、校青年融媒体中心主任');
}

function guide() {
  return heading('怎么逛报亭') + `
    <h3>湖边自由走动</h3>
    <p>按住 W、A、S、D 前进、左移、后退、右移，松开就停。也可以拖左下角的摇杆，或用滚轮小步前后走。拖动画面可以转身和抬头，也能用方向键左右转向、上下进退。</p>
    <p>点一下地面就会走过去。途中再点一下画面，或按空格、Esc，就能停在当前的位置。沿着柜台往右绕，走到侧门旁，门会自动滑开。</p>
    <h3>想快一点到达</h3>
    <p>点场景中的光点或右下角按钮可以自动走过去。数字键 1 至 5 依次前往湖畔、暖窗、门口、店内和扭蛋机。点左上角的店名回到湖边。</p>
    <h3>扭一颗作品</h3>
    <p>选好主题，顺时针拖动旋钮，或点击「转动旋钮」。等胶囊滚到托盘里，点一下就能取出并打开。纸签上印着这次抽到的项目名。点「查看作品」阅读创作过程，按 Esc 退出阅读或离开扭蛋机。</p>
    <h3>声音与阅读</h3>
    <p>报亭默认静音。点击右上角的扬声器可以开关环境声。树下的报刊架能翻阅作品目录，门边挂着简历，也可以从页面顶部直接打开。</p>` +
    row('index', '作品目录', '查看全部作品与经历') +
    row('cv', '个人简历', '教育背景与实习经历');
}

function article(id) {
  const { title, role, time, alt, body, extra, links } = works[id];
  let html = heading(title) + `<p>${[role, time].filter(Boolean).join(' · ')}</p>`;
  if (alt) {
    const src = './art/' + id + '.jpg';
    html += `<figure><img src="${src}" alt="${alt}"></figure>`;
  }
  html += body.map(text => `<p>${text}</p>`).join('');
  if (links) {
    html += '<div class="linkbar">' + links.map(([label, url]) =>
      `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}<svg aria-hidden="true"><use href="#up"/></svg></a>`
    ).join('') + '</div>';
  }
  if (extra) html += `<h3>${extra.title}</h3><p>${extra.body}</p>`;
  return html;
}

export function createPaper() {
  const dialog = document.querySelector('dialog');
  const contents = dialog.querySelector('#contents');
  const back = dialog.querySelector('#back');
  const pages = { index: catalog, cv: resume, guide, fusion: fusionPage };
  let current;
  let previous;

  function clearFusionLink() {
    if (location.hash === '#fusion') history.replaceState(history.state, '', location.href.split('#')[0]);
  }
  dialog.addEventListener('close', clearFusionLink);

  function render(id, restore) {
    if (current === 'fusion' && id !== current) clearFusionLink();
    current = id;
    dialog.classList.toggle('fusion-open', id === 'fusion');
    contents.innerHTML = Object.hasOwn(pages, id) ? pages[id]() : article(id);
    if (id === 'fusion') bindFusion(contents);
    const destination = previous?.id ?? 'index';
    back.style.visibility = id === 'index' ? 'hidden' : 'visible';
    back.innerHTML = arrow + (destination === 'cv' ? '简历' : '目录');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = restore?.scroll ?? 0;
    const origin = restore && contents.querySelector(`[data-page="${restore.focus}"]`);
    (origin || contents.querySelector('#paperTitle')).focus({ preventScroll: true });
  }

  function show(id) {
    if (!Object.hasOwn(pages, id) && !Object.hasOwn(works, id)) return;
    previous = undefined;
    render(id);
  }

  contents.addEventListener('click', event => {
    const next = event.target.closest('[data-page]')?.dataset.page;
    if (!next) return;
    if (current === 'guide') return show(next);
    previous = { id: current, scroll: dialog.scrollTop, focus: next };
    render(next);
  });
  back.addEventListener('click', () => {
    const restore = previous;
    previous = undefined;
    render(restore?.id ?? 'index', restore);
  });
  dialog.querySelector('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  return { show, works };
}
