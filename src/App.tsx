import { useEffect, useRef, useState, type MouseEvent } from 'react';

interface Video {
  title: string;
  duration: string;
  youtubeId: string;
}

// The first song is the current single: it is the word in the lens.
// Each song has a matching look in lens.frag, in the same order.
const VIDEOS: Video[] = [
  { title: 'Sarı', duration: '3:20', youtubeId: 'gxA2JTlQ3Vo' },
  { title: 'Sıfırdan Başladım', duration: '2:09', youtubeId: 'WRVkQYHn96s' },
  { title: 'Dərin', duration: '3:09', youtubeId: 'OSbkqWwDqWY' },
  { title: 'Tunel', duration: '2:53', youtubeId: 'u6pS7r7xkh0' },
  { title: 'Doğrular', duration: '3:21', youtubeId: 'VR-IdTanomI' },
];

const INSTAGRAM = 'https://www.instagram.com/elvinjabrayilovofficial';

const PROFILES = [
  { name: 'Spotify', about: 'Rəsmi artist profili və ən son treklər', url: 'https://open.spotify.com/artist/4SnYoDI05bWKx0MgOW1cmX' },
  { name: 'YouTube', about: 'Rəsmi musiqi videoları və premyeralar', url: 'https://www.youtube.com/@ElvinJabrayilovOfficial' },
  { name: 'Instagram', about: 'Gündəlik studiya anları və yeniliklər', url: INSTAGRAM },
  { name: 'TikTok', about: 'Canlı akustik parçalar və qısa videolar', url: 'https://www.tiktok.com/@elvinjabrayilovofficial' },
];

// Outlines traced from elvin.jpg, in its pixels: each lens, and the whole frame.
const LENS_L = 'M416,658C418.8,652.7 425.3,649.3 434,646C442.7,642.7 455.3,639.9 468,638C480.7,636.1 496.7,635 510,634.5C523.3,634 536.3,633.8 548,635C559.7,636.3 571.3,638.8 580,642C588.7,645.2 595.5,649.2 600,654C604.5,658.8 607,664.7 607,671C607,677.3 603.8,685.8 600,692C596.2,698.2 591.3,703.5 584,708C576.7,712.5 567.5,716.3 556,719C544.5,721.7 528.7,723.5 515,724C501.3,724.5 485.7,723.7 474,722C462.3,720.3 453,718 445,714C437,710 430.7,704 426,698C421.3,692 418.7,684.7 417,678C415.3,671.3 413.2,663.3 416,658Z';
const LENS_R = 'M700,642C701.3,635.7 709,632 716,628C723,624 731.3,621.2 742,618C752.7,614.8 766.7,611.7 780,609C793.3,606.3 808.7,603.7 822,602C835.3,600.3 849.7,598.8 860,599C870.3,599.2 878.3,599.5 884,603C889.7,606.5 892,613.2 894,620C896,626.8 896.7,636.7 896,644C895.3,651.3 893.7,657.7 890,664C886.3,670.3 881,677 874,682C867,687 858.3,690.7 848,694C837.7,697.3 824,700.2 812,702C800,703.8 786.7,705.2 776,705C765.3,704.8 756.3,703.8 748,701C739.7,698.2 732.7,693.8 726,688C719.3,682.2 712.3,673.7 708,666C703.7,658.3 698.7,648.3 700,642Z';
const FRAME = 'M367,621C370,617.2 377.8,618 385,617C392.2,616 400.8,614.8 410,615C419.2,615.2 425,618.2 440,618C455,617.8 483.3,614.7 500,614C516.7,613.3 526.7,613.3 540,614C553.3,614.7 568.8,616.2 580,618C591.2,619.8 599.2,622.8 607,625C614.8,627.2 621.2,630 627,631C632.8,632 636.5,631.5 642,631C647.5,630.5 654,629.5 660,628C666,626.5 671.3,624.5 678,622C684.7,619.5 690.8,616.2 700,613C709.2,609.8 723,605.8 733,603C743,600.2 747.7,598.8 760,596C772.3,593.2 792,589.2 807,586C822,582.8 836.7,579.5 850,577C863.3,574.5 875.2,572.2 887,571C898.8,569.8 914.2,567.7 921,570C927.8,572.3 926.2,579 928,585C929.8,591 931.3,600 932,606C932.7,612 932.8,616.5 932,621C931.2,625.5 929.5,629.7 927,633C924.5,636.3 919.5,636 917,641C914.5,646 914.8,655.7 912,663C909.2,670.3 905.3,679.3 900,685C894.7,690.7 890,693 880,697C870,701 853.3,705.8 840,709C826.7,712.2 813.8,714.8 800,716C786.2,717.2 768.5,717 757,716C745.5,715 738.7,713.2 731,710C723.3,706.8 717.2,702.2 711,697C704.8,691.8 699,684.2 694,679C689,673.8 686.7,668.3 681,666C675.3,663.7 667.8,664.7 660,665C652.2,665.3 639.7,666.5 634,668C628.3,669.5 629.2,669.8 626,674C622.8,678.2 619,686.7 615,693C611,699.3 606.8,706.3 602,712C597.2,717.7 594.2,722.8 586,727C577.8,731.2 566.2,734.7 553,737C539.8,739.3 521.3,740.5 507,741C492.7,741.5 478,740.8 467,740C456,739.2 448.7,738.7 441,736C433.3,733.3 428.3,729.7 421,724C413.7,718.3 403.7,707.8 397,702C390.3,696.2 384.8,695.5 381,689C377.2,682.5 376.3,671.2 374,663C371.7,654.8 368.2,647 367,640C365.8,633 364,624.8 367,621Z';

const watch = (video: Video) => `https://www.youtube.com/watch?v=${video.youtubeId}`;

export default function App() {
  const [video, setVideo] = useState<Video | null>(null);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (video) dialog.current?.showModal();
  }, [video]);

  // Plain links to YouTube until JavaScript is there; then they open the player.
  const play = (item: Video) => (e: MouseEvent<HTMLElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true }); // Safari does not focus tapped links, and the player returns focus here
    setVideo(item);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('Səhifəni paylaş', location.href); // some in-app browsers block the clipboard
    }
  };

  const close = () => dialog.current?.close();

  return (
    <>
      <main>
        <div className="track">
          <div className="stage">
            <canvas aria-hidden="true" />

            <section className="hero">
              <a className="glasses" href={watch(VIDEOS[0])} onClick={play(VIDEOS[0])} aria-label={`${VIDEOS[0].title}, klipə bax`}>
                <svg viewBox="0 6 1310 1342" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                  <image href="/elvin.jpg" width="1364" height="1354" />
                  <path id="lens-l" d={LENS_L} />
                  <path id="lens-r" d={LENS_R} />
                  <path id="play" d="M-20,-24L26,0L-20,24Z" transform="translate(511 680) rotate(-3)" />
                  <text x="800" y="675" transform="rotate(-8 800 660)">{VIDEOS[0].title}</text>
                </svg>
              </a>
              <div className="who">
                <h1>Elvin Cəbrayılov</h1>
                <p>a.k.a Elviss. Hip-Hop Rap və R&amp;B. Melodic Drama Ustası</p>
              </div>
              <nav className="links" aria-label="Rəsmi profillər">
                {PROFILES.map((p) => (
                  <a key={p.name} href={p.url} target="_blank" rel="noreferrer">{p.name}</a>
                ))}
              </nav>
            </section>

            <section className="songs" aria-labelledby="songs-h">
              <h2 id="songs-h" className="sr">Musiqi videoları</h2>
              <ol>
                {VIDEOS.map((v) => {
                  const words = v.title.split(' ');
                  return (
                    <li key={v.youtubeId}>
                      <a href={watch(v)} onClick={play(v)}>
                        <span className="t">{words.map((w, i) => <span key={w}>{i > 0 && ' '}{i > 0 && <br />}{w}</span>)}</span>{' '}
                        <span className="d">{v.duration}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </div>

        <section className="end">
          <div className="booking">
            <div>
              <h2>Konsert və əməkdaşlıq</h2>
              <p>Menecment ilə birbaşa əlaqə</p>
            </div>
            <div className="pair">
              <svg viewBox="362 564 580 180" aria-hidden="true">
                <clipPath id="frame"><path d={FRAME} /></clipPath>
                <image href="/elvin.jpg" width="1364" height="1354" clipPath="url(#frame)" />
              </svg>
              <a href={INSTAGRAM} target="_blank" rel="noreferrer">
                <svg viewBox="414 634 193 90" preserveAspectRatio="none" aria-hidden="true"><path d={LENS_L} /></svg>
                <span>Yazın</span>
              </a>
              <button type="button" onClick={share}>
                <svg viewBox="699 599 197 106" preserveAspectRatio="none" aria-hidden="true"><path d={LENS_R} /></svg>
                <span aria-live="polite">{copied ? 'Kopyalandı' : 'Paylaş'}</span>
              </button>
            </div>
          </div>
          <ul className="profiles">
            {PROFILES.map((p) => (
              <li key={p.name}>
                <a href={p.url} target="_blank" rel="noreferrer">
                  <strong>{p.name}</strong> <span>{p.about}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer>
        <p>© 2026 Elvin Cəbrayılov (Elviss)</p>
        <p>Azərbaycanlı hip hop rep sənətçisi</p>
        <p>Bakı • Rəsmi artist səhifəsi</p>
        <p>
          Dev by{' '}
          <a href="https://samir.az" target="_blank" rel="noreferrer">Samir Mahmudzadə</a> ·{' '}
          <a href="https://phoenixgroup.az" target="_blank" rel="noreferrer">Phoenix Creative Group</a>
        </p>
      </footer>

      <dialog ref={dialog} aria-labelledby="player-h" onClose={() => setVideo(null)} onClick={(e) => e.target === e.currentTarget && close()}>
        {video && (
          <>
            <div className="bar">
              <h2 id="player-h">{video.title}</h2>
              <button type="button" onClick={close}>Bağla</button>
            </div>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </>
        )}
      </dialog>
    </>
  );
}
