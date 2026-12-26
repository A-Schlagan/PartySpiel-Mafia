import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cards, smoke, roleKey } from '../design/art';
import { play, stop } from '../design/audio';

// Der Spiegel dreht sich nicht: solange man drueckt, lichtet sich der Nebel und die Rolle erscheint
export default function RoleCard({ role, name, rawRole }) {
    const { t } = useTranslation();
    const [isRevealed, setIsRevealed] = useState(false);

    const startReveal = () => { setIsRevealed(true); play('fx/reveal', 'card'); };
    const endReveal = () => { if (!isRevealed) return; setIsRevealed(false); stop('card'); };
    const key = roleKey(rawRole);

    return (
        <div
            data-hover
            onPointerDown={startReveal} onPointerUp={endReveal} onPointerLeave={endReveal} onPointerCancel={endReveal}
            onContextMenu={(e) => e.preventDefault()}
            className={`mirror ${isRevealed ? 'revealed' : ''} role-${key}`}>
            <img className="mirror-img" src={cards.unknown} alt="" draggable="false" />
            <img className="mirror-img mirror-role" src={cards[key]} alt="" draggable="false" />
            <div className="mirror-glass" aria-hidden="true">
                <i style={{ backgroundImage: `url(${smoke})` }} />
                <i style={{ backgroundImage: `url(${smoke})` }} />
            </div>
            <div className="mirror-label mirror-ask">
                <span className="meta">{name}</span>
                <strong>{t('role_card.your_role')}</strong>
                <span className="meta hint">{t('role_card.hold_prompt')}</span>
            </div>
            <div className="mirror-label mirror-answer" aria-hidden={!isRevealed}>
                <span className="meta">{t('role_card.your_role')}</span>
                <strong>{isRevealed ? role : ''}</strong>
                <p>{isRevealed ? t(`showcase.${key}_text`) : ''}</p>
            </div>
        </div>
    );
}
