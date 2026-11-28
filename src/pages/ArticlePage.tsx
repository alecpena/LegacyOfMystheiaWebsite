import { useParams } from 'react-router-dom';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import { CanonBadge, SpoilerChip, canonHelp } from '../components/common/CanonBadge';
import { InlineText } from '../components/articles/InlineText';
import { BlockView } from '../components/articles/Blocks';
import { TableOfContents } from '../components/articles/TableOfContents';
import { Connections } from '../components/articles/Connections';
import { Infobox } from '../components/infobox/Infobox';
import { ArticleCardGrid } from '../components/common/ArticleCard';
import { Link } from 'react-router-dom';
import { articlePath, categoryPath } from '../app/paths';
import { backlinksFor, getArticleBySlug, getCategory, relatedArticles, tableOfContents } from '../data/articleRepository';
import { usePageTitle } from '../app/usePageTitle';
import { NotFoundPage } from './NotFoundPage';
import { buildInfo } from '../data/archive';

export function ArticlePage() {
  const { slug } = useParams();
  const article = slug ? getArticleBySlug(slug) : undefined;
  usePageTitle(article?.title);
  if (!article) return <NotFoundPage />;

  const category = getCategory(article.category);
  const subcategory = category?.subcategories.find((s) => s.id === article.subcategory);
  const related = relatedArticles(article);
  const backlinks = backlinksFor(article.id);
  const toc = tableOfContents(article);
  const inPreview = buildInfo.mode !== 'public' && article.publicationStatus !== 'published';

  return (
    <>
      <Breadcrumbs
        trail={[
          ...(category ? [{ label: category.title, to: categoryPath(category.id) }] : []),
          ...(subcategory ? [{ label: subcategory.title }] : []),
          { label: article.title },
        ]}
      />
      <div className="content">
        <header className="article-head">
          <div className="eyebrow">{category?.title} · {article.type}</div>
          <h1 className="h1">{article.title}</h1>
          <p className="summary"><InlineText text={article.summary} /></p>
          <div className="pills">
            <CanonBadge status={article.canonStatus} />
            <SpoilerChip level={article.spoilerLevel} />
            {inPreview && <span className="pill">Canon review pending</span>}
          </div>
          {article.aliases.length > 0 && (
            <p className="muted" style={{ color: 'var(--muted)', fontSize: 13, margin: '4px 0 0' }}>
              Also searched as: {article.aliases.join(', ')}
            </p>
          )}
        </header>

        {article.canonStatus !== 'established' && (
          <div className="notice" role="note">
            <strong>{article.canonStatus === 'provisional' ? 'Provisional entry.' : 'Note.'}</strong>{' '}
            {canonHelp(article.canonStatus)} Details on this page may change as canon develops.
          </div>
        )}
        {article.stub && (
          <div className="notice" role="note">
            <strong>A short entry.</strong> This page is brief because the established lore doesn’t yet support more. It will grow as canon is confirmed, rather than being padded with guesses.
          </div>
        )}

        {article.heroImage && (
          <figure className="hero-image">
            <img src={article.heroImage.src} alt={article.heroImage.alt} />
            {article.heroImage.caption && <figcaption>{article.heroImage.caption}</figcaption>}
          </figure>
        )}

        <div className="layout">
          <article className="article">
            {article.sections.map((section) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`}>
                <h2 id={`${section.id}-h`}>
                  {section.heading}
                  {section.canonStatus && section.canonStatus !== 'established' && <CanonBadge status={section.canonStatus} />}
                  {section.spoilerLevel && <SpoilerChip level={section.spoilerLevel} />}
                </h2>
                {section.blocks.map((block, i) => <BlockView key={i} block={block} />)}
              </section>
            ))}

            {related.length > 0 && (
              <section id="related" aria-labelledby="related-h">
                <h2 id="related-h">Related articles</h2>
                <ArticleCardGrid items={related} />
              </section>
            )}

            {backlinks.length > 0 && (
              <section id="backlinks" aria-labelledby="backlinks-h">
                <h2 id="backlinks-h">What links here</h2>
                <ul className="chips">
                  {backlinks.map((b) => <li key={b.id}><Link to={articlePath(b.slug)}>{b.title}</Link></li>)}
                </ul>
              </section>
            )}
            {article.updatedAt && <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 30 }}>Last updated {article.updatedAt}</p>}
          </article>

          <div className="rail">
            <Infobox article={article} />
            <TableOfContents items={toc} />
            <Connections article={article} />
          </div>
        </div>
      </div>
    </>
  );
}
