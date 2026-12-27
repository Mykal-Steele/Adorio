import { projects } from '../shared/facts';

// One stop of the page: the crowd's scene, and the ids a link can land on
interface Stop {
  scene: string;
  ids: string[];
}

// On a phone the list of projects has a screen of its own, still under the name
export function stops(phone: boolean): Stop[] {
  const all: Stop[] = projects.map((p) => ({ scene: p.id, ids: [p.id] }));
  if (phone) all.unshift({ scene: 'top', ids: ['projects'] });
  else all[0].ids.unshift('projects');
  return [{ scene: 'top', ids: ['top'] }, ...all];
}
