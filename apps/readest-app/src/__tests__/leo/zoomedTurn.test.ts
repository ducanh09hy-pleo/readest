import { describe, expect, it, vi } from 'vitest';
import { RetainedPageTurn } from '@/app/reader/utils/retainedPageTurn';

type Args = ConstructorParameters<typeof RetainedPageTurn>;

const setup = (zoomed: boolean) => {
  const renderer = {
    beginPageTurn: vi.fn(async () => true),
    movePageTurn: vi.fn(),
    endPageTurn: vi.fn(async () => true),
    cancelPageTurn: vi.fn(),
  };
  const navigate = vi.fn(async () => {});
  const committed = vi.fn();
  const turn = new RetainedPageTurn(
    { navigate, keepsZoom: () => zoomed, isCaptureAllowed: () => true } as unknown as Args[0],
    { renderer, enabled: () => false, call: vi.fn() } as unknown as Args[1],
    committed,
  );
  return { turn, renderer, navigate, committed };
};

describe('swiping a zoomed page on Android', () => {
  it('navigates at the zoom in use, without the turn that resets it', async () => {
    const { turn, renderer, navigate, committed } = setup(true);
    await turn.beginDrag(true, false, 'push');
    await turn.endDrag(true);
    expect(navigate).toHaveBeenCalledWith(true);
    expect(renderer.beginPageTurn).not.toHaveBeenCalled();
    expect(committed).not.toHaveBeenCalled();
  });

  it('stays on the page when the swipe is let go early', async () => {
    const { turn, navigate } = setup(true);
    await turn.beginDrag(true, false, 'push');
    await turn.endDrag(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('still slides a page that is not zoomed', async () => {
    const { turn, renderer, navigate } = setup(false);
    await turn.beginDrag(true, false, 'push');
    await turn.endDrag(true);
    expect(renderer.beginPageTurn).toHaveBeenCalledWith(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
