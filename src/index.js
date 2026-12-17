import { createElement, forwardRef, useCallback, useRef } from 'react';
import ThreeForceGraph from 'three-forcegraph';

import fromThree from './fromThree';

const ForceGraphComp = fromThree(ThreeForceGraph, {
  initPropNames: [],
  methodNames: ['emitParticle', 'getGraphBbox', 'd3ReheatSimulation', 'd3Force', 'resetCountdown', 'tickFrame', 'refresh', 'getIntersectionData']
});

const getGraphEventIntersection = ({ intersections }) => {
  const lookupGlobeObj = o => // recurse up object chain until finding the graph object
    !o ? null : o.hasOwnProperty('__graphObjType') ? o : lookupGlobeObj(o.parent);

  return intersections
    .map(d => [d, lookupGlobeObj(d.object)])
    .sort(([_a, aObj], [_b, bObj]) => {
      // Prioritize graph objects
      if (!aObj) return 1;
      if (!bObj) return -1;

      // Prioritize nodes over links
      const isNode = o => o.__graphObjType === 'node';
      return isNode(bObj) - isNode(aObj);
    })[0][0];
};

const ForceGraph = forwardRef(({ onNodeHover, onLinkHover, onNodeClick, onLinkClick, ...ptProps }, ref) => {
  const curHoverD = useRef(null);
  const curHoverObjType = useRef(null);

  const onHoverInt = useCallback(e => {
    if (!onNodeHover && !onLinkHover) return;

    const intersection = getGraphEventIntersection(e);
    const hoverD = intersection && ref.current.getIntersectionData(intersection);

    if (hoverD === curHoverD.current) return;

    const prevD = curHoverD.current;
    curHoverD.current = hoverD;
    const hoverObjType = intersection?.object?.__graphObjType;
    const prevObjType = curHoverObjType.current;
    curHoverObjType.current = hoverObjType;

    if (prevD && (!hoverD || hoverObjType !== prevObjType)) {
      // Trigger null hovers when leaving a type
      ({ node: onNodeHover, link: onLinkHover }[prevObjType] || (() => {}))(null, prevD);
    }

    ({ node: onNodeHover, link: onLinkHover }[hoverObjType] || (() => {}))
      (hoverD, hoverObjType === prevObjType ? prevD : null);
  },[onNodeHover, onLinkHover]);

  const onClickInt = useCallback(e => {
    const intersection = getGraphEventIntersection(e);
    const d = intersection && ref.current.getIntersectionData(intersection);
    const objType = intersection?.object?.__graphObjType;

    const clickFn = { node: onNodeClick, link: onLinkClick }[objType];
    if(d && clickFn) {
      clickFn(d, e);
      e.stopPropagation();
    }
  }, [onNodeClick, onLinkClick]);

  return createElement(ForceGraphComp, {
    ...ptProps,
    ref,
    onPointerMove: onHoverInt,
    onClick: onClickInt
  });
});

export default ForceGraph;