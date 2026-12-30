import {
  _decorator,
  Color,
  Component,
  Game,
  game,
  Graphics,
  Label,
  Node,
  profiler,
  sys,
  UITransform,
  view,
} from 'cc';
import { createNewCity, fixedClock, type NewCityState } from 'city-core';

const ink = '#194944';
const muted = '#506E65';
const tag = '[P0-006]';

@_decorator.ccclass('GameBootstrap')
export class GameBootstrap extends Component {
  // 仅构建副本的 Main 场景写入批次，编辑器预览不冒充构建包。
  @_decorator.property
  buildId = '编辑器预览';

  protected start(): void {
    profiler.hideStats();
    const background = this.child(this.node, 'Paper').addComponent(Graphics);
    background.fillColor = new Color('#F7F3E4');
    background.rect(-500, -2400, 1000, 4800);
    background.fill();
    const stage = this.child(this.node, 'Preview');
    const fit = (): void => {
      const scale = Math.min(1, view.getVisibleSize().height / 1240);
      stage.setScale(scale, scale, 1);
    };
    fit();
    const hide = (): void => console.info(tag, 'hide');
    const show = (): void => {
      fit();
      console.info(tag, 'show');
    };
    view.on('canvas-resize', fit, this);
    game.on(Game.EVENT_HIDE, hide, this);
    game.on(Game.EVENT_SHOW, show, this);
    this.node.once(Node.EventType.NODE_DESTROYED, () => {
      view.off('canvas-resize', fit, this);
      game.off(Game.EVENT_HIDE, hide, this);
      game.off(Game.EVENT_SHOW, show, this);
    });
    this.text(stage, 'DEV · P0-006', 514, 25, '#976044');
    this.landscape(stage.addComponent(Graphics));
    const status = this.text(stage, '正在读取配置', -93, 31, ink);
    void this.loadCity(stage, status);
  }

  private async loadCity(stage: Node, status: Label): Promise<void> {
    let city: NewCityState;
    try {
      // 配置模块在载入时校验。延迟导入让校验错误可以在场景里明确呈现。
      const { firstCityConfig } = await import('game-config');
      const result = createNewCity(firstCityConfig, fixedClock(1500).now());
      if (!result.ok) throw new Error(result.error.code);
      city = result.state;
    } catch (error) {
      console.error(tag, this.buildId, 'game-config / createNewCity', error);
      if (!stage.isValid) return;
      status.string = '配置读取失败';
      status.color = new Color('#AB4327');
      this.text(stage, '请检查配置包和启动日志', -156, 26, muted);
      return;
    }
    if (!stage.isValid) return;
    const platform = sys.platform === sys.Platform.WECHAT_GAME ? '微信小游戏' : 'Web';
    this.text(stage, city.cityName, 431, 76, ink).isBold = true;
    status.string = '启动成功';
    const metrics = [
      ['初始金币', city.coins],
      ['接入住户', city.connectedHouseholds],
      ['每分钟收入', city.incomePerMinute],
    ] as const;
    const lines = this.child(stage, 'Dividers').addComponent(Graphics);
    lines.fillColor = new Color('#CAD5BF');
    for (const x of [-104, 104]) lines.rect(x, -248, 2, 80);
    lines.fill();
    metrics.forEach(([name, value], i) => {
      const x = (i - 1) * 208;
      const number = this.text(stage, String(value), -182, 46, ink);
      number.isBold = true;
      number.node.setPosition(x, -182);
      this.text(stage, name, -240, 26, muted).node.setPosition(x, -240);
    });
    this.tapTest(stage);
    this.details(stage, platform, city);
    console.info(tag, 'ready', JSON.stringify({ buildId: this.buildId, platform, ...city }));
  }

  private details(stage: Node, platform: string, city: NewCityState): void {
    const node = this.child(stage, 'ConfigDetails');
    node.setPosition(0, -493);
    node.getComponent(UITransform)?.setContentSize(670, 156);
    const id = city.configContentId;
    const summary = `${platform}  ·  配置 v${city.configVersion}  ·  ${id.slice(0, 8)}…`;
    const label = this.text(node, summary, 21, 26, muted);
    const detail = this.text(node, '查看完整标识', -28, 24, '#905636');
    let expanded = false;
    node.on(Node.EventType.TOUCH_END, () => {
      expanded = !expanded;
      label.node.setPosition(0, expanded ? 45 : 21);
      label.string = expanded
        ? `${platform}  ·  v${city.configVersion}  ·  ${this.buildId}`
        : summary;
      detail.string = expanded ? `${id.slice(0, 32)}\n${id.slice(32)}` : '查看完整标识';
      console.info(tag, 'details', expanded);
    });
  }

  private tapTest(stage: Node): void {
    const button = this.child(stage, 'TapTest');
    button.setPosition(0, -349);
    button.getComponent(UITransform)?.setContentSize(360, 96);
    const face = button.addComponent(Graphics);
    const caption = this.text(button, '点击测试', 0, 34, '#FFFFFF');
    let count = 0;
    const paint = (): void => {
      face.clear();
      face.fillColor = new Color(count % 2 ? '#AF5033' : ink);
      face.roundRect(-180, -48, 360, 96, 48);
      face.fill();
    };
    paint();
    button.on(Node.EventType.TOUCH_END, () => {
      caption.string = `已响应 ${++count} 次`;
      paint();
      console.info(tag, 'tap', count);
    });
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
        const y = 157 - (row + col) * 35;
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
