import { Link } from 'react-router-dom'

export function ShowroomGuide() {
  return <section className="showroom-guide" id="planning">
    <div>
      <h2>Проверьте, как шкаф<br />встанет в комнате.</h2>
      <p>Замерьте нишу и расстояние до препятствия перед фасадом. Конфигуратор покажет зазоры и даст открыть дверцы в 3D.</p>
      <Link className="intro-action" to="/configurator?mode=niche">Проверить в нише <span aria-hidden="true">↗</span></Link>
    </div>
    <dl>
      <div><dt>Корпус</dt><dd>1800 × 2200 × 600 мм</dd></div>
      <div><dt>Демо-ниша</dt><dd>1840 × 2300 × 650 мм</dd></div>
      <div><dt>Зазор по бокам</dt><dd>20 мм с каждой стороны</dd></div>
    </dl>
  </section>
}

export function ShowroomFooter() {
  return <footer className="showroom-footer">
    <strong>Furniture / Showroom</strong>
    <nav aria-label="Разделы шоурума">
      <a href="#projects">Проекты</a><a href="#materials">Материалы</a>
      <Link to="/configurator">Конфигуратор</Link>
    </nav>
  </footer>
}
