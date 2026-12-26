import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Magnetic } from '../design/Fx';
import { flightVideo } from '../design/art';
import { preload, play } from '../design/audio';

export default function Lobby({ socket, players, isHost }) {
    const { t, i18n } = useTranslation();

    // Film und Ansagen schon im Wartezimmer laden
    useEffect(() => { fetch(flightVideo).catch(() => {}); preload(i18n.language); }, [i18n.language]);
    const [mafiaCount, setMafiaCount] = useState(1);
    const [hasDoc, setHasDoc] = useState(true);
    const [hasDet, setHasDet] = useState(true);
    const [hasLady, setHasLady] = useState(false);

    const startGame = () => {
        play('fx/stamp');
        socket.emit('setupGame', { mafiaCount, hasDoctor: hasDoc, hasDetective: hasDet, hasLady });
    };

    const toggles = [
        ['doctor', hasDoc, setHasDoc],
        ['detective', hasDet, setHasDet],
        ['lady', hasLady, setHasLady]
    ];

    return (
        <div className="lobby-wrapper">
            {isHost && (
                <div className="lobby-host">
                    <div className="set-row">
                        <label htmlFor="mafiaCount">{t('lobby.mafia_count')}</label>
                        <div className="stepper">
                            <button type="button" aria-label="-" onClick={() => setMafiaCount(Math.max(1, mafiaCount - 1))}>−</button>
                            <input
                                id="mafiaCount"
                                type="number"
                                value={mafiaCount}
                                onChange={e => setMafiaCount(Number(e.target.value))}
                                min="1"
                            />
                            <button type="button" aria-label="+" onClick={() => setMafiaCount(mafiaCount + 1)}>+</button>
                        </div>
                    </div>

                    {toggles.map(([key, value, set]) => (
                        <label key={key} className="set-row">
                            <span>{t(`lobby.${key}`)}</span>
                            <input type="checkbox" className="switch" checked={value} onChange={e => set(e.target.checked)} />
                        </label>
                    ))}

                    <Magnetic>
                        <button onClick={startGame} className="btn-primary btn-start-game">{t('lobby.start_game')}</button>
                    </Magnetic>
                </div>
            )}

            <div className="roster">
                <div className="roster-head">
                    <h3>{t('lobby.waiting_room')}</h3>
                    <span className="meta">{t('lobby.players_ready', { count: players.length })}</span>
                </div>
                <ul>
                    {players.map((p, i) => (
                        <li key={p.playerId}>
                            <span className="meta">{String(i + 1).padStart(2, '0')}</span>
                            <span className="p-name">{p.name}</span>
                            {p.role !== 'Spectator' && p.role !== 'Noch nicht verteilt' && <span className="meta p-ready">✓</span>}
                            {p.isHost && <span className="meta p-host">{t('roles.spielleiter')}</span>}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
