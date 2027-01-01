import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { findList, lists, relatedLists, TitleList } from '../../shared/seo.js';
import { tmdb, toItem, uniqueItems } from '../lib/tmdb';
import { useAsync, useTitle } from '../lib/hooks';
import { LANG, t } from '../lib/i18n';
import { PosterCard, PosterGridSkeleton } from '../components/PosterCard';
import { ErrorNote, PageHeader, PosterGrid } from '../components/ui';
import { NotFound } from './NotFound';

const groups = [...new Set(lists.map(l => l.group[LANG]))].map(name => ({ name, lists: lists.filter(l => l.group[LANG] === name) }));

const ListLinks = ({ items, short }: { items: TitleList[]; short?: boolean }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map(l => <li key={l.slug} className="max-w-full"><Link to={`/lists/${l.slug}`} className="chip h-auto min-h-11 whitespace-normal py-2">{(short && l.short?.[LANG]) || l[LANG][0]}</Link></li>)}
  </ul>
);

export function Lists() {
  useTitle(t('Ready-made lists'));
  return (
    <div>
      <PageHeader title={t('Ready-made lists')} subtitle={t('Lists by service and theme, always up to date.')} />
      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {groups.map(group => (
          <section key={group.name} className="grid gap-4 py-7 md:grid-cols-[14rem_1fr]">
            <h2 className="font-display text-3xl leading-tight text-red-600 dark:text-red-400">{group.name}</h2>
            <ListLinks items={group.lists} short />
          </section>
        ))}
      </div>
    </div>
  );
}

export function ListPage() {
  const { slug = '' } = useParams();
  const list = findList(slug);
  return list ? <Titles key={slug} list={list} /> : <NotFound />;
}

function Titles({ list }: { list: TitleList }) {
  const [pages, setPages] = useState(2);
  const [title, description] = list[LANG];
  useTitle(title);
  const { data, loading, error, retry } = useAsync(async () => {
    const found = await Promise.all(Array.from({ length: pages }, (_, i) => tmdb(`/discover/${list.type}`, { include_adult: 'false', ...list.params, page: i + 1 })));
    return { items: uniqueItems(found.flatMap(f => f.results.map((r: any) => toItem(r, list.type)))), more: found[0].total_pages > pages };
  }, [list, pages]);

  return (
    <div>
      <PageHeader title={title} subtitle={description} />
      {error ? <ErrorNote onRetry={retry} /> : !data ? <PosterGridSkeleton count={24} /> : (
        <>
          <PosterGrid>{data.items.map(item => <PosterCard key={item.id} item={item} />)}</PosterGrid>
          {data.more && pages < 5 && <div className="mt-10 text-center"><button className="btn-ghost" disabled={loading} onClick={() => setPages(pages + 1)}>{t('Show more')}</button></div>}
        </>
      )}
      <section className="mt-14">
        <h2 className="mb-4 font-display text-3xl">{t('More lists')}</h2>
        <ListLinks items={relatedLists(list)} />
      </section>
    </div>
  );
}
