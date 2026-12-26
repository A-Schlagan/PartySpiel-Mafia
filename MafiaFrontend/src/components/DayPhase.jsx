import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Lines, Media } from '../design/Fx';
import { morningVideo, morningPoster } from '../design/art';

export default function DayPhase({ socket, phase, me, players, tieCandidates, currentVotes, opener }) {
    const { t } = useTranslation();
    const [votedFor, setVotedFor] = useState(null);

    useEffect(() => {
        setVotedFor(null);
    }, [phase]);

    const vote = (targetId) => {
        setVotedFor(targetId);
        socket.emit('voteDay', { voterId: me.playerId, targetId });
    };

    let candidates = players.filter(p => p.isAlive && p.playerId !== me.playerId);

    if (phase === 'DAY_TIEBREAKER') {
        candidates = candidates.filter(p => tieCandidates.includes(p.playerId));
    }

    const votesAgainstMe = Object.entries(currentVotes || {})
        .filter(([_, targetId]) => targetId === me.playerId)
        .map(([voterId]) => {
            const p = players.find(pl => pl.playerId === voterId);
            return p ? p.name : t('day.unknown');
        });

    const getVotersForCandidate = (candidateId) => {
        const voters = Object.entries(currentVotes || {})
            .filter(([voterId, targetId]) => targetId === candidateId)
            .map(([voterId]) => {
                const p = players.find(pl => pl.playerId === voterId);
                return p ? p.name : t('day.unknown');
            });

        return voters;
    };

    const getPhaseTitle = () => {
        if (phase === 'DAY_DISCUSS') return t('day.title_discuss');
        if (phase === 'DAY_VOTE' || phase === 'DAY_TIEBREAKER') return t('day.title_vote');
        return t('day.title_report'); 
    };

    const voting = phase === 'DAY_VOTE' || phase === 'DAY_TIEBREAKER';

    return (
        <div className={`day ${voting ? 'is-voting' : ''}`}>
            {!voting && <Media video={morningVideo} poster={morningPoster} parallax={false} className="day-art" once />}
            <Lines key={getPhaseTitle()} as="h1" lines={getPhaseTitle()} className="display-l" />

            {phase === 'DAY_ANNOUNCE' && <><p className="town-wakes">{t('cue.morning')}</p><p className="lead pulse">{t('day.announcement')}</p></>}

            {phase === 'DAY_DISCUSS' && opener && (
                <div className="opener">
                    <span className="meta">{t('day.opener_label')}</span>
                    <Lines key={opener} as="p" lines={opener} className="display-xl" />
                </div>
            )}

            {voting && (
                <div className="vote">
                    {phase === 'DAY_TIEBREAKER' ? (
                        <div className="tie">
                            <h3>{t('day.tie_title')}</h3>
                            <p>{t('day.tie_desc')} {t('day.tie_subdesc')}</p>
                        </div>
                    ) : (
                        <p className="lead">{t('day.vote_prompt')}</p>
                    )}

                    <div className="targets">
                        {candidates.map(p => {
                            const voters = getVotersForCandidate(p.playerId);
                            return (
                                <button key={p.playerId}
                                    onClick={() => vote(p.playerId)}
                                    disabled={votedFor !== null}
                                    className={`target btn-vote ${votedFor === p.playerId ? 'selected' : ''}`}>
                                    <span className="p-name">{p.name}</span>
                                    {voters.length > 0 && <span className="meta voters">{voters.join(', ')}</span>}
                                </button>
                            );
                        })}
                    </div>

                    {votedFor && <p className="meta confirmed">{t('day.vote_confirmed')}</p>}

                    <div className={`against ${votesAgainstMe.length > 0 ? 'hot' : ''}`}>
                        <span className="meta">{t('day.votes_against_me')}</span>
                        <strong>{votesAgainstMe.length > 0 ? votesAgainstMe.join(', ') : t('day.no_votes')}</strong>
                    </div>
                </div>
            )}
        </div>
    );
}
