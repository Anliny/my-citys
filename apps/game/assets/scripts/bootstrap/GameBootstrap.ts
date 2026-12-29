import { _decorator, Color, Component, Graphics, Label, Node, profiler, UITransform, view } from 'cc';

const ink = '#194944';

@_decorator.ccclass('GameBootstrap')
export class GameBootstrap extends Component {
  protected start(): void {
    profiler.hideStats();
    const stage = this.child(this.node, 'Preview');
    const fit = (): void => {
      const scale = Math.min(1, view.getVisibleSize().height / 1120);
      stage.setScale(scale, scale, 1);
    };
    fit();
    view.on('canvas-resize', fit, this);
    this.node.once(Node.EventType.NODE_DESTROYED, () => view.off('canvas-resize', fit, this));

    const art = stage.addComponent(Graphics);
    art.fillColor = new Color('#F7F3E4');
    art.rect(-500, -2000, 1000, 4000);
    art.fill();
    this.text(stage, '两岸小城', 390, 78, ink);
    this.text(stage, 'DEV · P0-002', 493, 24, '#976044');
    this.landscape(art);
    this.text(stage, '启动成功', -285, 34, ink);

    const button = this.child(stage, 'TapTest');
    button.setPosition(0, -415);
    button.getComponent(UITransform)?.setContentSize(340, 96);
    const face = button.addComponent(Graphics);
    const caption = this.text(button, '点击测试', 0, 34, '#FFFFFF');
    let count = 0;
    const paint = (): void => {
      face.clear();
      face.fillColor = new Color(count % 2 ? '#AF5033' : ink);
      face.roundRect(-170, -48, 340, 96, 48);
      face.fill();
    };
    paint();
    button.on(Node.EventType.TOUCH_END, () => {
      caption.string = `已响应 ${++count} 次`;
      paint();
      console.info('[P0-002] tap', count);
    });
    console.info('[P0-002] Main 启动成功', view.getVisibleSize().toString());
  }

  private child(parent: Node, name: string): Node {
    const node = new Node(name);
    node.layer = parent.layer;
    parent.addChild(node);
    node.addComponent(UITransform);
    return node;
  }

  private text(parent: Node, value: string, y: number, size: number, hex: string): Label {
    const node = this.child(parent, value);
    node.setPosition(0, y);
    const label = node.addComponent(Label);
    label.fontSize = size;
    label.lineHeight = size + 10;
    label.color = new Color(hex);
    label.string = value;
    return label;
  }

  private landscape(g: Graphics): void {
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const x = (col - row) * 66;
        const y = 48 - (row + col) * 35;
        const river = col === 0;
        const top = river ? '#54BABA' : (row + col) % 2 ? '#A6CC86' : '#C8DB91';
        for (const depth of [22, 0]) {
          g.fillColor = new Color(depth ? (river ? '#257F88' : '#568465') : top);
          g.moveTo(x, y + 34 - depth);
          g.lineTo(x + 65, y);
          g.lineTo(x + 65, y - depth);
          g.lineTo(x, y - 34 - depth);
          g.lineTo(x - 65, y - depth);
          g.lineTo(x - 65, y);
          g.close();
          g.fill();
        }
        if (river) {
          g.strokeColor = new Color('#C0F4E6');
          g.lineWidth = 4;
          g.moveTo(x - 16, y - 8);
          g.lineTo(x + 16, y + 8);
          g.stroke();
        } else if ((row * 2 + col) % 3 === 0) {
          for (const [offset, color] of ['#256754', '#388765', '#62A86D'].entries()) {
            g.fillColor = new Color(color);
            g.circle(x, y + 10 + offset * 14, 23 - offset * 4);
            g.fill();
          }
        }
      }
    }
  }
}
