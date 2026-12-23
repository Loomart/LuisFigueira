import { useMemo } from 'react';
import { coverPage } from '../../data/stories';
import Scene from '../../stories/Scene';

/** Portada: los personajes del cuento, quietos, sobre su fondo. */
const StoryCover = ({ cover }) => {
  const page = useMemo(() => coverPage(cover), [cover]);
  return <span className="story-cover"><Scene page={page} still /></span>;
};

export default StoryCover;
