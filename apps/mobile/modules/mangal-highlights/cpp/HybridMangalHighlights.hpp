#pragma once

#include "HybridMangalHighlightsSpec.hpp"

namespace margelo::nitro::mangalhighlights {

class HybridMangalHighlights : public HybridMangalHighlightsSpec {
public:
  HybridMangalHighlights() : HybridObject(TAG) {}

  std::optional<std::shared_ptr<ArrayBuffer>> tokenize(SourceText source,
                                                       double language) override;
};

} // namespace margelo::nitro::mangalhighlights
