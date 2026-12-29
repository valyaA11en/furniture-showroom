import { Link } from 'react-router-dom'

export function ShowroomIntro() {
  return (
    <section className="intro" aria-labelledby="intro-title">
      <header className="intro-nav">
        <a className="intro-brand" href="#top">Furniture / Showroom</a>
        <nav aria-label="Навигация по шоуруму">
          <a href="#furniture">Каталог</a>
          <a href="#projects">Проекты</a>
          <a href="#materials">Материалы</a>
          <a href="#planning">Проверка ниши</a>
        </nav>
      </header>
      <div className="intro-layout">
        <div className="intro-copy">
          <h1 id="intro-title">Шкаф по вашим размерам</h1>
          <p>Задайте габариты, выберите полки, штанги и ящики. Цена меняется вместе с конфигурацией.</p>
          <Link className="intro-action" to="/configurator">Собрать шкаф</Link>
        </div>
        <figure>
          <div className="intro-frame">
            <img src="/showroom-wardrobe.jpg" srcSet="/showroom-wardrobe-480.jpg 480w, /showroom-wardrobe-960.jpg 960w, /showroom-wardrobe.jpg 1536w" sizes="(max-width: 800px) calc(100vw - 32px), 60vw" alt="Встроенный шкаф со светлым дубом и открытой секцией" width="1536" height="1024" fetchPriority="high" />
          </div>
          <figcaption>Светлый дуб в интерьере</figcaption>
        </figure>
      </div>
    </section>
  )
}
