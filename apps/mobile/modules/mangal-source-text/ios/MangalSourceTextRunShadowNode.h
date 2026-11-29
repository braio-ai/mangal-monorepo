#pragma once

#include <react/renderer/components/MangalSourceTextSpec/EventEmitters.h>
#include <react/renderer/components/MangalSourceTextSpec/Props.h>
#include <react/renderer/components/MangalSourceTextSpec/States.h>
#include <react/renderer/components/view/ConcreteViewShadowNode.h>

namespace facebook::react {
extern const char MangalSourceTextRunComponentName[];

using MangalSourceTextRunShadowNode =
    ConcreteViewShadowNode<MangalSourceTextRunComponentName, MangalSourceTextRunProps,
                           MangalSourceTextRunEventEmitter, MangalSourceTextRunState>;
} // namespace facebook::react
