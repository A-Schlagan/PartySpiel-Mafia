import React, { useState, useEffect, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines, Media } from '../design/Fx';
import { roleArt, nightVideo, moon } from '../design/art';

const TimerBar = memo(({ duration }) => (
    <div className="timer-container">
        <div key={duration} className="timer-bar" style={{ animationDuration: `${duration}ms` }}></div>
    </div>
));

export default function NightPhase({ socket, phase, me, players, duration, cue }) {
    const { t } = useTranslation();
    const [mafiaVotes, setMafiaVotes] = useState({});
    const [hasActed, setHasActed] = useState(false);
    const [localSelection, setLocalSelection] = useState(null); 

    useEffect(() => {
        if (me.isAlive) {
            if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 150, 50, 200]);
        }
    }, []);

    useEffect(() => {
        setMafiaVotes({});
        setLocalSelection(null); 

        if (me.lastAction) {
            setHasActed(true);
        } else {
            setHasActed(false);
        }
    }, [phase, me.lastAction]);

    useEffect(() => {
        const handleMafiaUpdate = (votes) => {
            setMafiaVotes(votes);
        };
        socket.on('mafiaVoteUpdate', handleMafiaUpdate);
        return () => { socket.off('mafiaVoteUpdate', handleMafiaUpdate); };
    }, [socket]);

    const handleActionClick = (targetId) => {
        if (!me.isAlive) return;
        
        setLocalSelection(targetId);

        if (phase === 'NIGHT_MAFIA') {
            socket.emit('mafiaVote', { voterId: me.playerId, targetId });
        } else {
            setTimeout(() => {
                setHasActed(true); 
                if (phase === 'NIGHT_DOCTOR') socket.emit('doctorAction', targetId);
                if (phase === 'NIGHT_DETECTIVE') socket.emit('detectiveAction', targetId);
                if (phase === 'NIGHT_LADY') socket.emit('ladyAction', targetId);
            }, 2000); 
        }
    };

    const isActive = 
        (phase === 'NIGHT_MAFIA' && me.role === 'Mafia' && me.isAlive) ||
        (phase === 'NIGHT_DOCTOR' && me.role === 'Arzt' && me.isAlive) ||
        (phase === 'NIGHT_DETECTIVE' && me.role === 'Detektiv' && me.isAlive) ||
        (phase === 'NIGHT_LADY' && me.role === 'Lady' && me.isAlive);

    if (phase === 'NIGHT_TRANSITION') {
        const line = {
            mafia_sleep_sound: 'mafia_sleep', doctor_sleep_sound: 'doctor_sleep',
            detective_sleep_sound: 'detective_sleep', lady_sleep_sound: 'lady_sleep'
        }[cue] || 'night_start';
        return (
            <div className="shut">
                <Media video={nightVideo} poster={moon} parallax={false} className="backdrop" />
                <div className="lid lid-top" /><div className="lid lid-bottom" />
                <div className={line === 'night_start' ? 'band late' : 'band'} key={line}>
                    <Lines lines={t(`cue.${line}`, { returnObjects: true })} className="display-l" delay={0.3} />
                </div>
            </div>
        );
    }

    const nameOf = (id) => players.find(pl => pl.playerId === id)?.name || t('night.unknown');

    const ability = (kind, list) => (
        <section className={`act act-${kind}`}>
            <Media src={roleArt[kind]} parallax={false} className="act-art" />
            <Lines lines={t(`night.${kind}_title`)} className="display-l" />
            <p className="lead">{t(`night.${kind}_choose`)}</p>
            {kind !== 'detective' && <p className="note">{t(`night.${kind}_desc`)}</p>}
            {hasActed ? <div className="done fade-in">{t(`night.${kind}_done`)}</div> : (
                <div className="targets">
                    {list.map(p => (
                        <button key={p.playerId} onClick={() => handleActionClick(p.playerId)}
                            className={`target btn-${kind} ${localSelection === p.playerId ? 'selected' : ''}`}>
                            <span className="p-name">{p.name}</span>
                        </button>
                    ))}
                </div>
            )}
        </section>
    );

    const renderContent = () => {

        if (phase === 'NIGHT_MAFIA' && me.role === 'Mafia' && me.isAlive) {
            const otherMafias = players.filter(p => p.role === 'Mafia' && p.playerId !== me.playerId);
            return (
                <section className="act act-mafia">
                    <Media src={roleArt.mafia} parallax={false} className="act-art" />
                    <Lines lines={t('night.mafia_title').split(' ')} className="display-l blood" />

                    {otherMafias.length > 0 && (
                        <p className="partners">
                            <span className="meta">{t('night.mafia_partners')}</span>
                            {otherMafias.map(p => <strong key={p.playerId}>{p.name}</strong>)}
                        </p>
                    )}

                    <p className="lead">{t('night.mafia_choose')}</p>
                    <div className="targets">
                        {players.filter(p => p.isAlive && p.role !== 'Mafia').map(p => {
                            const voterIds = Object.keys(mafiaVotes).filter(vid => mafiaVotes[vid] === p.playerId);
                            const isMySelection = mafiaVotes[me.playerId] === p.playerId || localSelection === p.playerId;
                            return (
                                <button key={p.playerId} onClick={() => handleActionClick(p.playerId)}
                                    className={`target btn-mafia ${voterIds.length > 0 ? 'voted' : ''} ${isMySelection ? 'selected' : ''}`}>
                                    <span className="p-name">{p.name}</span>
                                    {voterIds.length > 0 && <span className="meta voters">{voterIds.map(nameOf).join(', ')}</span>}
                                </button>
                            );
                        })}
                    </div>
                </section>
            );
        }

        if (phase === 'NIGHT_DOCTOR' && me.role === 'Arzt' && me.isAlive) {
            return ability('doctor', players.filter(p => p.isAlive));
        }

        if (phase === 'NIGHT_DETECTIVE' && me.role === 'Detektiv' && me.isAlive) {
            return ability('detective', players.filter(p => p.isAlive && p.playerId !== me.playerId));
        }

        if (phase === 'NIGHT_LADY' && me.role === 'Lady' && me.isAlive) {
            return ability('lady', players.filter(p => p.isAlive && p.playerId !== me.playerId));
        }

        return (
            <div className="sleep">
                <Media video={nightVideo} poster={moon} parallax={false} className="backdrop" />
                <Lines lines={t('night.sleep_title')} className="display-xl" />
                <p className="lead">{t('night.sleeping')}</p>
            </div>
        );
    };

    return (
        <div className="night">
            {isActive && <TimerBar key={phase} duration={duration} />}
            {renderContent()}
        </div>
    );
}
