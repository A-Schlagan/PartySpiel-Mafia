import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import RoleCard from './RoleCard';
import { Film } from '../design/Film';
import { flightVideo, flightPoster } from '../design/art';

// Erst die Kamerafahrt, dann friert der Spiegel als Rollenkarte ein
export default function RoleReveal({ role, rawRole, name, children }) {
    const { t } = useTranslation();
    const [watched, setWatched] = useState(false);

    if (!watched) {
        return <Film src={flightVideo} poster={flightPoster} audio="fx/flight" skip={t('ui.skip')} onDone={() => setWatched(true)} />;
    }
    return (
        <div className="screen reveal">
            <RoleCard role={role} rawRole={rawRole} name={name} />
            {children}
        </div>
    );
}
