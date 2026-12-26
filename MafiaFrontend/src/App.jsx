import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { v4 as uuidv4 } from 'uuid';
import QRCode from 'react-qr-code';
import Swal from 'sweetalert2';
import './App.css';
import { useTranslation } from 'react-i18next';

import Lobby from './components/Lobby';
import RoleReveal from './components/RoleReveal';
import NightPhase from './components/NightPhase';
import DayPhase from './components/DayPhase';
import AdminMenu from './components/AdminMenu';
import LanguageSelector from './components/LanguageSelector';
import ServerWakeOverlay from './components/ServerWakeOverlay';
import { Atmosphere, Lines, Magnetic, Media } from './design/Fx';
import Showcase from './design/Showcase';
import { Film, DeathScreen } from './design/Film';
import { play, playServerSound, prime } from './design/audio';
import { moon, dossier, gate, nightVideo, introVideo, introPoster, mafiaWinVideo, mafiaWinPoster, townWinVideo, townWinPoster } from './design/art';

const introSeen = () => { try { return !!sessionStorage.getItem('mafia_intro'); } catch { return false; } };

const SERVER_URL = "https://partyspiel-mafia.onrender.com";
const CLIENT_URL = "https://party-spiel-mafia.vercel.app";

// Weckt den Render-Server sofort beim Laden und hält ihn wach, solange das Spiel offen ist
const pingServer = () => fetch(`${SERVER_URL}/ping`, { cache: 'no-store' }).catch(() => {});
pingServer();

function App() {
  const { t, i18n } = useTranslation();
  const [socket, setSocket] = useState(null);
  const [serverReady, setServerReady] = useState(false);
  const [me, setMe] = useState(null);
  const [players, setPlayers] = useState([]);
  const [gamePhase, setGamePhase] = useState("LOBBY");
  const [settings, setSettings] = useState({});
  const [announcement, setAnnouncement] = useState("");
  const [tieCandidates, setTieCandidates] = useState([]);
  const [discussionOpener, setDiscussionOpener] = useState(null);
  const [currentVotes, setCurrentVotes] = useState({});
  const [roleConfirmed, setRoleConfirmed] = useState(false);
  const [nightReady, setNightReady] = useState(false);
  const [phaseDuration, setPhaseDuration] = useState(0);
  const [winner, setWinner] = useState(null);
  const [showGameOverOverlay, setShowGameOverOverlay] = useState(false);
  const [wantsAdmin, setWantsAdmin] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [intro, setIntro] = useState(() => (introSeen() ? 'done' : 'gate'));
  const [nightCue, setNightCue] = useState('night_start_sound');

  const endIntro = () => {
    try { sessionStorage.setItem('mafia_intro', '1'); } catch { /* ohne Speicher */ }
    setIntro('done');
  };

  // Intro-Ton schon am Eingang laden, damit er mit dem Film startet
  useEffect(() => { if (intro === 'gate') prime('fx/intro'); }, []);

  // Abschlussmusik und Ansage zum Sieger
  useEffect(() => {
    if (gamePhase !== 'GAME_OVER' || !winner) return;
    play(`${i18n.language?.startsWith('ru') ? 'ru' : 'de'}/${winner === 'MAFIA' ? 'mafia_wins' : 'town_wins'}`, 'voice');
  }, [gamePhase, winner]);

  const playerId = useRef(localStorage.getItem("mafia_pid") || uuidv4());
  const wasAlive = useRef(true);
  const wakeLockRef = useRef(null);

  const isMobile = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  };

  const requestWakeLock = async () => {
    if (!isMobile()) return;
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch (err) {
        console.error(`${err.name}, ${err.message}`);
      }
    }
  };

  const enterFullScreen = () => {
    if (!isMobile()) return;
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(err => console.log(err));
    } else if (elem.webkitRequestFullscreen) {
      elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) {
      elem.msRequestFullscreen();
    }
  };

  const triggerVibration = (pattern) => {
    if (navigator.vibrate) navigator.vibrate(pattern);
  };

  const playSound = (soundKey) => playServerSound(soundKey, i18n.language);

  const logout = () => {
    if (socket) {
      socket.emit('disconnectPlayer', playerId.current);
    }

    localStorage.removeItem("mafia_name");
    localStorage.removeItem("mafia_pid");
    localStorage.removeItem("mafia_isAdmin");
    setTimeout(() => {
      window.location.reload();
    }, 200);
  };

  const handleLogin = () => {
    const n = document.getElementById("nameInput").value;
    if (!n) return;

    setIsAdmin(wantsAdmin);
    enterFullScreen();
    requestWakeLock();
    localStorage.setItem("mafia_name", n);
    socket.emit('joinGame', { playerId: playerId.current, name: n, isAdmin: wantsAdmin });
  };

  useEffect(() => {
    localStorage.setItem("mafia_pid", playerId.current);
    const newSocket = io(SERVER_URL, { transports: ['websocket'] });
    // Manager-Event: bleibt erhalten, auch wenn unten socket.off('connect') läuft
    newSocket.io.on('open', () => setServerReady(true));
    setSocket(newSocket);
    return () => newSocket.close();
  }, []);

  // Keep-Alive: Render schläft nach 15 Min ohne Anfragen ein
  useEffect(() => {
    const interval = setInterval(pingServer, 5 * 60 * 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') pingServer(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

    // PWA Installations-Einladung (Android direkt, iOS als Hinweis, 1 Tag Pause bei "Später")
  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    // Nicht anzeigen, wenn bereits als App installiert oder Spieler schon eingeloggt
    if (isStandalone || localStorage.getItem("mafia_name")) return;

    const dismissedUntil = Number(localStorage.getItem("mafia_pwa_dismissed_until") || 0);
    if (Date.now() < dismissedUntil) return;

    const snoozeOneDay = () => {
      localStorage.setItem("mafia_pwa_dismissed_until", String(Date.now() + 24 * 60 * 60 * 1000));
    };

    let promptShown = false;

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      if (promptShown) return;
      promptShown = true;

      Swal.fire({
        title: t('pwa.title'),
        text: t('pwa.text_android'),
        imageUrl: '/icon_mafia.png',
        imageWidth: 80,
        imageHeight: 80,
        showCancelButton: true,
        confirmButtonText: t('pwa.btn_install'),
        cancelButtonText: t('pwa.btn_later'),
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#555',
        background: '#1e1e23',
        color: '#ffffff'
      }).then(async (result) => {
        if (result.isConfirmed) {
          e.prompt();
          const choice = await e.userChoice;
          if (choice.outcome !== 'accepted') snoozeOneDay();
        } else {
          snoozeOneDay();
        }
      });
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // iPhone / iPad Hinweis (Apple unterstützt keinen direkten Install-Button)
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    let iosTimer = null;

    if (isIOS) {
      iosTimer = setTimeout(() => {
        Swal.fire({
          title: t('pwa.title'),
          html: t('pwa.text_ios'),
          imageUrl: '/icon_mafia.png',
          imageWidth: 80,
          imageHeight: 80,
          confirmButtonText: t('pwa.btn_later'),
          confirmButtonColor: '#555',
          background: '#1e1e23',
          color: '#ffffff'
        }).then(() => {
          snoozeOneDay();
        });
      }, 1200);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      if (iosTimer) clearTimeout(iosTimer);
    };
  }, []);


  useEffect(() => {
    if (me) {
      if (wasAlive.current === true && me.isAlive === false) {
        setTimeout(() => {
            if (navigator.vibrate) {
                navigator.vibrate([500, 200, 1000]); 
            }
        }, 500); 
      }
      wasAlive.current = me.isAlive;
    }
  }, [me]);

  useEffect(() => {
    if (gamePhase === 'GAME_OVER') {
      triggerVibration([2000]);
    }
  }, [gamePhase]);

  useEffect(() => {
    if (gamePhase !== 'READY_CHECK') {
      setNightReady(false);
    }
  }, [gamePhase]);

  useEffect(() => {
    if (socket) {
      socket.on('connect', () => {
        const name = localStorage.getItem("mafia_name");
        if (name) socket.emit('joinGame', { playerId: playerId.current, name });
      });

      socket.on('recoverState', (data) => {
        let recoveredMe = data.me;
        if (data.myActionTarget) {
          recoveredMe = { ...recoveredMe, lastAction: data.myActionTarget };
        }
        setMe(recoveredMe);
        setPlayers(data.allPlayers);
        setGamePhase(data.gamePhase);
        setSettings(data.settings);
        if (data.tieCandidates) setTieCandidates(data.tieCandidates);
        if (data.dayVotes) setCurrentVotes(data.dayVotes);
        if (data.phaseEndTime) {
          const now = Date.now();
          const remaining = data.phaseEndTime - now;
          setPhaseDuration(remaining > 0 ? remaining : 0);
        }
      });

      socket.on('voteUpdate', (votes) => setCurrentVotes(votes));
      socket.on('updatePlayerList', (list) => setPlayers(list));
      socket.on('receiveRole', (role) => setMe(prev => ({ ...prev, role, isAlive: true })));

      socket.on('gameStateUpdate', (data) => {
        if (data.gamePhase) setGamePhase(data.gamePhase);
        if (data.gamePhase === 'GAME_OVER' && data.winner) {
          setWinner(data.winner);
          setShowGameOverOverlay(true);
          setTimeout(() => setShowGameOverOverlay(false), 10000);
        }
        if (data.discussionOpener) setDiscussionOpener(data.discussionOpener);
        if (data.gamePhase === 'NIGHT_TRANSITION' || data.gamePhase === 'LOBBY') setDiscussionOpener(null);
        if (data.players) {
          setPlayers(data.players);
          const myServerState = data.players.find(p => p.playerId === playerId.current);
          if (myServerState) setMe(prev => ({ ...prev, ...myServerState }));
        }
        if (data.tieCandidates) setTieCandidates(data.tieCandidates);

        if (data.phaseEndTime) {
          const now = Date.now();
          const remaining = data.phaseEndTime - now;
          setPhaseDuration(remaining > 0 ? remaining : 0);
        } else if (data.duration) {
          setPhaseDuration(data.duration);
        } else {
          setPhaseDuration(0);
        }
      });

      socket.on('announcement', (msg) => {
        if (msg.includes(':')) {
          const [key, val1, val2] = msg.split(':');
          setAnnouncement(t(`announcements.${key}`, { val1, val2 }));
        } else {
          setAnnouncement(t(`announcements.${msg}`));
        }
      });

      socket.on('nightAnnouncement', ({ sound }) => { if (sound) { playSound(sound); setNightCue(sound); } });

      socket.on('dayAnnouncement', ({ title, text }) => {
        const tTitle = t(`announcements.${title}`);
        const tText = t(`announcements.${text}`);
        
        const isGameOver = title.includes("GEWINNT") || text.includes("GEWINNT") || title.includes("VORBEI");
        
        if (!isGameOver) {
          Swal.fire({ title: tTitle, text: tText, timer: 5000, showConfirmButton: false });
        }
        setAnnouncement(tText);
      });

      socket.on('detectiveResult', (data) => {
        const messageHtml = data.isEvil
          ? `<div class="pulse-text">${t('night.detective_result_mafia')}</div>`
          : `<div class="pulse-text" style="color: #28a745">${t('night.detective_result_citizen')}</div>`;
        Swal.fire({
          html: messageHtml,
          timer: 5000,
          background: '#121212',
          color: '#ffffff',
          confirmButtonText: t('host_console.understood'),
          confirmButtonColor: '#3085d6'
        });
      });

      socket.on('playSound', (type) => playSound(type));

      socket.on('gameReset', (updatedPlayerList) => {
        setGamePhase("LOBBY");
        setPlayers(updatedPlayerList);
        setTieCandidates([]);
        setAnnouncement("");
        setCurrentVotes({});
        setRoleConfirmed(false);

        if (me && me.playerId !== 'host') {
          setMe(prev => ({ ...prev, role: t('roles.not_assigned'), isAlive: true, lastAction: null }));
        }
        Swal.fire({ icon: 'info', title: t('admin.btn_reset'), text: t('host_console.game_restarted_msg'), timer: 5000, showConfirmButton: false });
      });

      socket.on('forceReload', () => {
        // 1. Verhindert, dass sich das normale Neustart-Popup hiermit überschneidet
        socket.off('gameReset'); 
        
        // 2. Speicher restlos leeren
        localStorage.clear(); 

        // 3. Broadcast-Info an ALLE Spieler anzeigen
        Swal.fire({
          icon: 'warning',
          title: t('admin.kicked_title'),
          text: t('admin.kicked_text'),
          timer: 3500,
          showConfirmButton: false,
          allowOutsideClick: false,
          background: '#1e1e23',
          color: '#ffffff'
        }).then(() => {
          // 4. Wenn das Popup nach 3,5 Sekunden verschwindet, lädt die Seite 100% sicher neu!
          window.location.reload();
        });
      });
    }

    return () => {
      if (socket) {
        socket.off('connect');
        socket.off('recoverState');
        socket.off('voteUpdate');
        socket.off('updatePlayerList');
        socket.off('receiveRole');
        socket.off('gameStateUpdate');
        socket.off('announcement');
        socket.off('nightAnnouncement');
        socket.off('dayAnnouncement');
        socket.off('detectiveResult');
        socket.off('playSound');
        socket.off('gameReset');
        socket.off('forceReload');
      }
    };
  }, [socket, me]);

  const getTranslatedRole = (role) => {
    switch (role?.toLowerCase()) {
      case 'mafia': return t('roles.mafia');
      case 'arzt':
      case 'doctor': return t('roles.doctor');
      case 'detektiv':
      case 'detective': return t('roles.detective');
      case 'lady': return t('roles.lady');
      case 'spectator': return t('roles.spectator');
      default: return t('roles.not_assigned');
    }
  };

  if (!me && intro === 'gate') return (
    <div className="gate">
      <Atmosphere />
      <Media src={gate} parallax={false} className="backdrop ken" />
      <video src={introVideo} preload="auto" muted playsInline hidden />
      <header className="topbar"><span /><LanguageSelector /></header>
      <div className="gate-body">
        <Lines key={i18n.language} as="h1" lines={t('login.title')} className="wordmark" />
        <Magnetic>
          <button className="btn-primary" onClick={() => setIntro('film')}>{t('ui.enter')}</button>
        </Magnetic>
        <p className="meta">{t('ui.sound_on')}</p>
      </div>
    </div>
  );

  if (!me && intro === 'film') return (
    <><Atmosphere /><Film src={introVideo} poster={introPoster} audio="fx/intro" skip={t('ui.skip')} onDone={endIntro} /></>
  );

  if (!me) return (
    <div className="landing">
      <Atmosphere />
      {!serverReady && <ServerWakeOverlay />}
      <section className="desk">
        <div className="stage">
          <img className="stage-art" src={dossier} alt="" draggable="false" />
          <form className="dossier" onSubmit={(e) => { e.preventDefault(); play('fx/stamp'); handleLogin(); }}>
            <label className="d-label" htmlFor="nameInput">{t('file.name_short')}</label>
            <input id="nameInput" className="d-input" autoComplete="off" />
            <button type="submit" className={`d-button ${wantsAdmin ? 'as-host' : ''}`}>
              {wantsAdmin ? t('login.open_lobby') : t('login.join')}
            </button>
            <label className="d-host">
              <span>{t('login.as_host')}</span>
              <input type="checkbox" className="switch" checked={wantsAdmin} onChange={(e) => setWantsAdmin(e.target.checked)} />
            </label>
          </form>
        </div>
        <header className="topbar">
          <span className={`meta status ${serverReady ? 'on' : ''}`}>{serverReady ? t('ui.online') : t('ui.waking')}</span>
          <LanguageSelector />
        </header>
      </section>
      <Showcase />
    </div>
  );

  const isNight = gamePhase.startsWith('NIGHT');
  return (
    <div className={`player ${isNight ? 'night-mode' : ''}`}>
      <Atmosphere />
      <header className="topbar">
        <span className="brand">{t('login.title')}</span>
        <span className="meta who">{me.name}</span>
        <AdminMenu socket={socket} isAdmin={isAdmin} onLogout={logout} />
      </header>

      {gamePhase === 'LOBBY' && (
        <div className="screen">
          <Lines key={i18n.language} as="h1" lines={t('lobby.waiting').replace('...', '').split(' ')} className="display-l" />
          <Lobby socket={socket} players={players} isHost={isAdmin} />
          {isAdmin && (
            <div className="qr">
              <QRCode value={CLIENT_URL} size={132} viewBox={`0 0 256 256`} bgColor="#EAEAE5" fgColor="#080808" />
              <span className="meta">{CLIENT_URL.replace('https://', '')}</span>
            </div>
          )}
        </div>
      )}

      {gamePhase === 'ROLE_REVEAL' && (
        <RoleReveal role={getTranslatedRole(me.role)} rawRole={me.role} name={me.name}>
          <Magnetic>
            <button disabled={roleConfirmed} onClick={() => {
              enterFullScreen();
              requestWakeLock();
              socket.emit('playerReady', me.playerId);
              setRoleConfirmed(true);
            }} className="btn-primary">
              {roleConfirmed ? t('app.sun_down') : t('app.ready_first_night')}
            </button>
          </Magnetic>
        </RoleReveal>
      )}

      {gamePhase === 'READY_CHECK' && (
        <div className="screen dusk">
          <Media video={nightVideo} poster={moon} parallax={false} className="backdrop" />
          <Lines key={i18n.language} lines={t('app.sun_down').replace('...', '').split(' ')} className="display-xl" />
          <Magnetic>
            <button onClick={() => {
              socket.emit('playerReady', me.playerId);
              setNightReady(true);
            }} disabled={nightReady} className="btn-primary">
              {nightReady ? t('app.waiting_others') : t('app.ready_night')}
            </button>
          </Magnetic>
        </div>
      )}

      {showGameOverOverlay && (
        <div className={`game-over-overlay winner-${winner?.toLowerCase()}`}>
          <Media video={winner === 'MAFIA' ? mafiaWinVideo : townWinVideo} poster={winner === 'MAFIA' ? mafiaWinPoster : townWinPoster} parallax={false} className="backdrop" once />
          <div className="go-text">
            <span className="meta">{t('app.game_over')}</span>
            <Lines lines={t(winner === 'MAFIA' ? 'app.mafia_wins' : 'app.citizens_wins').split(' ')} className="display-xl" />
          </div>
        </div>
      )}

      {gamePhase.startsWith('NIGHT') && <NightPhase socket={socket} phase={gamePhase} me={me} players={players} duration={phaseDuration} cue={nightCue} />}
      {gamePhase.startsWith('DAY') && <DayPhase socket={socket} phase={gamePhase} me={me} players={players} tieCandidates={tieCandidates} currentVotes={currentVotes} opener={discussionOpener} />}

      {!me.isAlive && me.role !== 'Spectator' && gamePhase !== 'LOBBY' && gamePhase !== 'GAME_OVER' && (
        <DeathScreen title={t('app.you_are_dead')} text={t('app.wait_for_end')} />
      )}

      {gamePhase === 'GAME_OVER' && (
        <div className="screen">
          {winner && <img className="final-still" src={winner === 'MAFIA' ? mafiaWinPoster : townWinPoster} alt="" />}
          <Lines as="h1" lines={t('app.game_over').split(' ')} className="display-xl" />
          <h2 className="lead">{announcement}</h2>
        </div>
      )}
    </div>
  );
}

export default App;