/* Исходные учебные материалы игры «Векторный маршрут».
   Вопросы и задания перенесены из листа ведущего; отмеченные неточности исправлены. */
window.GAME_DATA = (() => {
  const questions = [
    {
      id: 'q01',
      prompt: 'Что такое вектор? Чем он отличается от отрезка?',
      answer: 'Вектор — это направленный отрезок, характеризующийся длиной (модулем) и направлением. Обычный отрезок имеет длину, но не задаёт направление.'
    },
    {
      id: 'q02',
      prompt: 'Какой вектор называется нулевым? Как он обозначается и чему равен его модуль?',
      answer: 'Нулевой вектор — вектор, у которого начало и конец совпадают. Обозначается нулём со стрелкой; его модуль равен 0, направление не определено.'
    },
    {
      id: 'q03',
      prompt: 'Что такое направление вектора? Могут ли быть равными векторы, лежащие на параллельных прямых?',
      answer: 'Направление показывает, куда направлен вектор от начала к концу. Да: векторы на параллельных прямых могут быть равными, если они сонаправлены и имеют одинаковую длину.'
    },
    {
      id: 'q04',
      prompt: 'Сформулируйте определение равных векторов.',
      answer: 'Векторы называются равными, если они сонаправлены и их длины равны.'
    },
    {
      id: 'q05',
      prompt: 'Верно ли, что если →AB = →CD, то четырёхугольник ABCD — параллелограмм? Ответ поясните.',
      answer: 'Нет. Для стандартного векторного признака параллелограмма нужно равенство →AB = →DC: противоположные стороны должны быть равны и направлены одинаково при таком выборе обозначений. В исходном условии направление второго вектора записано наоборот.'
    },
    {
      id: 'q06',
      prompt: 'Как складываются два вектора по правилу треугольника?',
      answer: 'Из произвольной точки откладывают первый вектор, затем из его конца — второй. Сумма — вектор, соединяющий начало первого с концом второго.'
    },
    {
      id: 'q07',
      prompt: 'Как складываются два вектора по правилу параллелограмма? В каком случае это правило применимо?',
      answer: 'Два неколлинеарных вектора откладывают от общего начала и строят на них параллелограмм. Диагональ, выходящая из общего начала, задаёт сумму векторов.'
    },
    {
      id: 'q08',
      prompt: 'Сформулируйте законы сложения векторов: переместительный и сочетательный.',
      answer: 'Переместительный: →a + →b = →b + →a. Сочетательный: (→a + →b) + →c = →a + (→b + →c).'
    },
    {
      id: 'q09',
      prompt: 'Как построить разность двух векторов →a − →b?',
      answer: 'Если отложить оба вектора от одной точки, разность →a − →b направлена из конца →b в конец →a. Также →a − →b = →a + (−→b).'
    },
    {
      id: 'q10',
      prompt: 'Какие векторы называются коллинеарными?',
      answer: 'Коллинеарные векторы лежат на одной прямой или на параллельных прямых.'
    },
    {
      id: 'q11',
      prompt: 'Как связаны коллинеарность и умножение на число?',
      answer: 'Для ненулевых векторов →a и →b они коллинеарны тогда и только тогда, когда существует число k, такое что →b = k·→a.'
    },
    {
      id: 'q12',
      prompt: 'Что означает умножить вектор →a на число k?',
      answer: 'Получить вектор k·→a, коллинеарный →a, с модулем |k·→a| = |k|·|→a|. При k > 0 направление сохраняется, при k < 0 меняется на противоположное, при k = 0 получается нулевой вектор.'
    },
    {
      id: 'q13',
      prompt: 'Сформулируйте свойства умножения вектора на число.',
      answer: '(kl)→a = k(l→a); (k + l)→a = k→a + l→a; k(→a + →b) = k→a + k→b.'
    },
    {
      id: 'q14',
      prompt: 'Какой вектор называется сонаправленным с данным? А противоположно направленным?',
      answer: 'Для ненулевых векторов: сонаправленные направлены в одну сторону; противоположно направленные — в противоположные стороны. Нулевой вектор не имеет определённого направления, поэтому эти термины к нему не применяют.'
    },
    {
      id: 'q15',
      prompt: 'Верно ли утверждение: «Если векторы сонаправлены и их длины равны, то они равны»?',
      answer: 'Да. Это следует из определения равных векторов: они сонаправлены и имеют одинаковые длины.'
    },
    {
      id: 'q16',
      prompt: 'Могут ли длины ненулевых векторов быть равными, а сами векторы — не равными? Приведите пример.',
      answer: 'Да. Например, →AB и →BA имеют одинаковую длину, но противоположные направления, поэтому не равны.'
    },
    {
      id: 'q17',
      prompt: 'От некоторой точки отложены все возможные векторы, равные данному. Что представляет собой множество их концов?',
      answer: 'Одну точку: из заданной начальной точки можно отложить ровно один вектор, равный данному. Ответ «окружность» в исходном листе ведущего исправлен.'
    },
    {
      id: 'q18',
      prompt: 'Сколько можно отложить векторов от данной точки, равных данному ненулевому вектору?',
      answer: 'Ровно один вектор.'
    },
    {
      id: 'q19',
      prompt: 'Какой вектор называется суммой двух неколлинеарных векторов по правилу параллелограмма?',
      answer: 'Это диагональ параллелограмма, построенного на данных векторах как на смежных сторонах и выходящая из их общего начала.'
    },
    {
      id: 'q20',
      prompt: 'Чему равна сумма двух противоположных векторов?',
      answer: 'Нулевому вектору: →a + (−→a) = →0.'
    },
    {
      id: 'q21',
      prompt: 'Какой вектор называется разностью двух векторов? Какой вектор является разностью →a − →b?',
      answer: 'Разность →a − →b — это такой вектор →c, что →b + →c = →a. Если оба вектора отложены от одной точки, он направлен из конца →b в конец →a.'
    },
    {
      id: 'q22',
      prompt: 'Как с помощью векторов доказать, что диагонали параллелограмма точкой пересечения делятся пополам?',
      answer: 'Пусть O — начало отсчёта, а M и N — середины диагоналей AC и BD. Из →AB = →DC следует →OB − →OA = →OC − →OD, значит →OA + →OC = →OB + →OD. Поэтому →OM = ½(→OA + →OC) = ½(→OB + →OD) = →ON. Следовательно, M = N: диагонали имеют общую середину.'
    },
    {
      id: 'q23',
      prompt: 'Чему равна сумма векторов →AB + →BC + →CA для любого треугольника ABC?',
      answer: 'Нулевому вектору →0: последовательное сложение векторов образует замкнутую ломаную.'
    },
    {
      id: 'q24',
      prompt: 'При каком условии для ненулевых векторов →a и →b верно равенство |→a + →b| = |→a| + |→b|?',
      answer: 'Тогда и только тогда, когда векторы сонаправлены.'
    },
    {
      id: 'q25',
      prompt: 'Как проверить, являются ли два ненулевых вектора коллинеарными?',
      answer: 'Нужно проверить, существует ли число k, такое что один вектор равен произведению другого на это число: →b = k·→a.'
    }
  ];

  const tasks = [
    {
      id: 't01',
      title: 'Правило треугольника',
      prompt: 'Дан треугольник ABC. Постройте вектор →AB + →BC.',
      answer: 'По правилу треугольника →AB + →BC = →AC.'
    },
    {
      id: 't02',
      title: 'Векторы параллелограмма',
      prompt: 'Дан параллелограмм ABCD. Выразите →AC через →AB и →AD. Выразите →BD через эти же векторы.',
      answer: '→AC = →AB + →AD. Для второго вектора: →BD = →AD − →AB (или −→AB + →AD).'
    },
    {
      id: 't03',
      title: 'Построение линейной комбинации',
      prompt: 'Нарисуйте два неколлинеарных вектора →x и →y. Постройте вектор →p = 2→x − →y.',
      answer: 'От общей точки отложить 2→x, затем от его конца отложить −→y. Вектор из исходной точки в конечную точку построения — искомый →p.'
    },
    {
      id: 't04',
      title: 'Формула середины отрезка',
      prompt: 'Точка M — середина отрезка AB. Докажите с помощью векторов, что для любой точки O верно: →OM = ½(→OA + →OB).',
      answer: '→OM = →OA + →AM и →OM = →OB + →BM. Так как M — середина AB, →AM = −→BM. Складывая равенства, получаем 2→OM = →OA + →OB, откуда →OM = ½(→OA + →OB).'
    },
    {
      id: 't05',
      title: 'Коллинеарность и коэффициент',
      prompt: 'Векторы →a и →b коллинеарны. Известно, что |→a| = 3, |→b| = 5. Сколько решений имеет уравнение →a = k·→b? Назовите k для каждого решения.',
      answer: 'Два решения: k = 3/5, если векторы сонаправлены, и k = −3/5, если они противоположно направлены.'
    },
    {
      id: 't06',
      title: 'Координаты и длина вектора',
      prompt: 'На координатной плоскости заданы точки A(2; 1), B(5; 3). Найдите координаты вектора →AB и его длину.',
      answer: '→AB = (5 − 2; 3 − 1) = (3; 2). |→AB| = √(3² + 2²) = √13.'
    },
    {
      id: 't07',
      title: 'Медиана треугольника',
      prompt: 'В треугольнике ABC точка M — середина стороны BC. Выразите вектор →AM через векторы →AB и →AC.',
      answer: '→BC = →AC − →AB; →BM = ½→BC. Поэтому →AM = →AB + →BM = ½→AB + ½→AC = ½(→AB + →AC).'
    },
    {
      id: 't08',
      title: 'Операции с координатами',
      prompt: 'Даны векторы →a = (2; −1), →b = (−3; 4). Найдите координаты →c = 3→a − 2→b и длину вектора →c.',
      answer: '3→a = (6; −3), 2→b = (−6; 8). →c = (12; −11). |→c| = √(12² + (−11)²) = √265.'
    }
  ];

  const bonuses = [
    { id: 'b-boost', title: 'Сигнал усилился!', text: 'Ты поймал попутную волну. Переместись вперёд на 3 клетки!', effect: 'move', steps: 3 },
    { id: 'b-boost', title: 'Сигнал усилился!', text: 'Ты поймал попутную волну. Переместись вперёд на 3 клетки!', effect: 'move', steps: 3 },
    { id: 'b-back', title: 'Внимание, химическая нестабильность!', text: 'Произошёл выброс. Откатись на 5 клеток назад.', effect: 'move', steps: -5 },
    { id: 'b-back', title: 'Внимание, химическая нестабильность!', text: 'Произошёл выброс. Откатись на 5 клеток назад.', effect: 'move', steps: -5 },
    { id: 'b-reroll', title: 'Векторная интуиция', text: 'Ты можешь перебросить кубик, если результат броска тебя не устроил.', effect: 'reroll' },
    { id: 'b-reroll', title: 'Векторная интуиция', text: 'Ты можешь перебросить кубик, если результат броска тебя не устроил.', effect: 'reroll' },
    { id: 'b-reroll', title: 'Векторная интуиция', text: 'Ты можешь перебросить кубик, если результат броска тебя не устроил.', effect: 'reroll' },
    { id: 'b-reroll', title: 'Векторная интуиция', text: 'Ты можешь перебросить кубик, если результат броска тебя не устроил.', effect: 'reroll' },
    { id: 'b-card', title: 'Обнаружен стабильный изотоп!', text: 'Возьми одну дополнительную карточку и сохрани её для любого своего хода.', effect: 'extra-card' },
    { id: 'b-card', title: 'Обнаружен стабильный изотоп!', text: 'Возьми одну дополнительную карточку и сохрани её для любого своего хода.', effect: 'extra-card' },
    { id: 'b-skip', title: 'Рация заглушена помехами!', text: 'Пропусти следующий ход для перенастройки.', effect: 'skip' },
    { id: 'b-skip', title: 'Рация заглушена помехами!', text: 'Пропусти следующий ход для перенастройки.', effect: 'skip' }
  ];

  // Порядок клеток перенесён с фотографии поля. Каждая ячейка, включая пустые
  // чёрные/красные/жёлтые клетки и переходы между рядами, является шагом.
  const rows = [
    [
      { id: 'start', kind: 'start', label: 'СТАРТ' },
      ...[1, 2, 3].map(n => ({ id: `n${n}`, kind: 'number', number: n })),
      { id: 'q-after-3', kind: 'question' },
      { id: 'n4', kind: 'number', number: 4 },
      { id: 'b-after-4', kind: 'bonus' },
      { id: 'n5', kind: 'number', number: 5 },
      { id: 'n6', kind: 'number', number: 6 },
      { id: 'q-after-6', kind: 'question' },
      { id: 'n7', kind: 'number', number: 7 },
      { id: 'n8', kind: 'number', number: 8 },
      { id: 'b-after-8', kind: 'bonus' },
      { id: 'n9', kind: 'number', number: 9 },
      { id: 'n10', kind: 'number', number: 10 },
      { id: 'q-after-10', kind: 'question' },
      { id: 'n11', kind: 'number', number: 11 },
      { id: 'n12', kind: 'number', number: 12 },
      { id: 'n13', kind: 'number', number: 13 },
      { id: 'n14', kind: 'number', number: 14 },
      { id: 'q-after-14', kind: 'question', connector: true }
    ],
    [
      { id: 'n15', kind: 'number', number: 15 },
      { id: 'b-after-15', kind: 'bonus' },
      { id: 'n16', kind: 'number', number: 16 },
      { id: 'n17', kind: 'number', number: 17 },
      { id: 'q-after-17', kind: 'question' },
      { id: 'n18', kind: 'number', number: 18 },
      { id: 'n19', kind: 'number', number: 19 },
      { id: 'n20', kind: 'number', number: 20 },
      { id: 'q-after-20', kind: 'question' },
      { id: 'n21', kind: 'number', number: 21 },
      { id: 'n22', kind: 'number', number: 22 },
      { id: 'n23', kind: 'number', number: 23 },
      { id: 't-after-23', kind: 'task' },
      { id: 'n24', kind: 'number', number: 24 },
      { id: 'n25', kind: 'number', number: 25 },
      { id: 'q-after-25', kind: 'question' },
      { id: 'n26', kind: 'number', number: 26 },
      { id: 'n27', kind: 'number', number: 27 },
      { id: 'n28', kind: 'number', number: 28 },
      { id: 'n29', kind: 'number', number: 29 },
      { id: 't-after-29', kind: 'task', connector: true }
    ],
    [
      { id: 'n30', kind: 'number', number: 30 },
      { id: 'n31', kind: 'number', number: 31 },
      { id: 'q-after-31', kind: 'question' },
      { id: 'n32', kind: 'number', number: 32 },
      { id: 'n33', kind: 'number', number: 33 },
      { id: 'b-after-33', kind: 'bonus' },
      { id: 'n34', kind: 'number', number: 34 },
      { id: 'n35', kind: 'number', number: 35 },
      { id: 'q-after-35', kind: 'question' },
      { id: 'n36', kind: 'number', number: 36 },
      { id: 'n37', kind: 'number', number: 37 },
      { id: 't-after-37', kind: 'task' },
      { id: 'n38', kind: 'number', number: 38 },
      { id: 'n39', kind: 'number', number: 39 },
      { id: 'n40', kind: 'number', number: 40 },
      { id: 'q-after-40', kind: 'question' },
      { id: 'n41', kind: 'number', number: 41 },
      { id: 'n42', kind: 'number', number: 42 },
      { id: 'n43', kind: 'number', number: 43 },
      { id: 'n44', kind: 'number', number: 44 },
      { id: 'q-after-44', kind: 'question', connector: true }
    ],
    [
      { id: 'n45', kind: 'number', number: 45 },
      { id: 'n46', kind: 'number', number: 46 },
      { id: 'n47', kind: 'number', number: 47 },
      { id: 'b-after-47', kind: 'bonus' },
      { id: 'n48', kind: 'number', number: 48 },
      { id: 'n49', kind: 'number', number: 49 },
      { id: 'n50', kind: 'number', number: 50 },
      { id: 'b-after-50', kind: 'bonus' },
      { id: 'n51', kind: 'number', number: 51 },
      { id: 'n52', kind: 'number', number: 52 },
      { id: 'q-after-52', kind: 'question' },
      { id: 'n53', kind: 'number', number: 53 },
      { id: 't-after-53', kind: 'task' },
      { id: 'n54', kind: 'number', number: 54 },
      { id: 'q-after-54', kind: 'question' },
      { id: 'n55', kind: 'number', number: 55 },
      { id: 'n56', kind: 'number', number: 56 },
      { id: 'b-after-56', kind: 'bonus' },
      { id: 'n57', kind: 'number', number: 57 },
      { id: 'q-after-57', kind: 'question', connector: true }
    ],
    [
      { id: 'n58', kind: 'number', number: 58 },
      { id: 'n59', kind: 'number', number: 59 },
      { id: 'n60', kind: 'number', number: 60 },
      { id: 'q-after-60', kind: 'question' },
      { id: 'n61', kind: 'number', number: 61 },
      { id: 'n62', kind: 'number', number: 62 },
      { id: 'b-after-62', kind: 'bonus' },
      { id: 'n63', kind: 'number', number: 63 },
      { id: 'n64', kind: 'number', number: 64 },
      { id: 'q-after-64', kind: 'question' },
      { id: 'n65', kind: 'number', number: 65 },
      { id: 'n66', kind: 'number', number: 66 },
      { id: 'n67', kind: 'number', number: 67 },
      { id: 't-after-67', kind: 'task' },
      { id: 'n68', kind: 'number', number: 68 },
      { id: 'n69', kind: 'number', number: 69 },
      { id: 'q-after-69', kind: 'question' },
      { id: 'n70', kind: 'number', number: 70 },
      { id: 'n71', kind: 'number', number: 71 },
      { id: 'n72', kind: 'number', number: 72 },
      { id: 't-after-72', kind: 'task', connector: true }
    ],
    [
      { id: 'n73', kind: 'number', number: 73 },
      { id: 'n74', kind: 'number', number: 74 },
      { id: 'b-after-74', kind: 'bonus' },
      { id: 'n75', kind: 'number', number: 75 },
      { id: 'n76', kind: 'number', number: 76 },
      { id: 'q-after-76', kind: 'question' },
      { id: 'n77', kind: 'number', number: 77 },
      { id: 'n78', kind: 'number', number: 78 },
      { id: 'b-after-78', kind: 'bonus' },
      { id: 'n79', kind: 'number', number: 79 },
      { id: 'n80', kind: 'number', number: 80 },
      { id: 'q-after-80', kind: 'question' },
      { id: 'n81', kind: 'number', number: 81 },
      { id: 'n82', kind: 'number', number: 82 },
      { id: 'n83', kind: 'number', number: 83 },
      { id: 'n84', kind: 'number', number: 84 },
      { id: 'q-after-84', kind: 'question' },
      { id: 'n85', kind: 'number', number: 85 },
      { id: 'n86', kind: 'number', number: 86 },
      { id: 't-after-86', kind: 'task', connector: true }
    ],
    [
      { id: 'n87', kind: 'number', number: 87 },
      { id: 'n88', kind: 'number', number: 88 },
      { id: 'b-after-88', kind: 'bonus' },
      { id: 'n89', kind: 'number', number: 89 },
      { id: 'n90', kind: 'number', number: 90 },
      { id: 'n91', kind: 'number', number: 91 },
      { id: 'q-after-91', kind: 'question' },
      { id: 'n92', kind: 'number', number: 92 },
      { id: 'n93', kind: 'number', number: 93 },
      { id: 'b-after-93', kind: 'bonus' },
      { id: 'n94', kind: 'number', number: 94 },
      { id: 'n95', kind: 'number', number: 95 },
      { id: 'q-after-95', kind: 'question' },
      { id: 'n96', kind: 'number', number: 96 },
      { id: 'n97', kind: 'number', number: 97 },
      { id: 'n98', kind: 'number', number: 98 },
      { id: 'n99', kind: 'number', number: 99 },
      { id: 'q-after-99', kind: 'question' },
      { id: 'n100', kind: 'number', number: 100 },
      { id: 'n101', kind: 'number', number: 101 },
      { id: 't-after-101', kind: 'task' },
      { id: 'finish', kind: 'finish', label: 'ФИНИШ' }
    ]
  ];

  return { questions, tasks, bonuses, rows };
})();
