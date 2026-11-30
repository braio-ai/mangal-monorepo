#import "MangalSourceTextRun.h"
#import <React/RCTFabricComponentsPlugins.h>
#import "MangalSourceTextRunComponentDescriptor.h"
#import <react/renderer/components/MangalSourceTextSpec/Props.h>
#import <react/renderer/components/MangalSourceTextSpec/RCTComponentViewHelpers.h>

using namespace facebook::react;

@interface MangalSourceTextRun () <RCTMangalSourceTextRunViewProtocol>

@end

@implementation MangalSourceTextRun {
  NSString *_text;
}

+ (ComponentDescriptorProvider)componentDescriptorProvider {
  return concreteComponentDescriptorProvider<
      MangalSourceTextRunComponentDescriptor>();
}

- (instancetype)initWithFrame:(CGRect)frame {
  if (self = [super initWithFrame:frame]) {
    static const auto defaultProps =
        std::make_shared<const MangalSourceTextRunProps>();
    _props = defaultProps;
  }
  return self;
}

- (void)updateProps:(Props::Shared const &)props
           oldProps:(Props::Shared const &)oldProps {
  const auto &oldViewProps =
      *std::static_pointer_cast<MangalSourceTextRunProps const>(_props);
  const auto &newViewProps =
      *std::static_pointer_cast<MangalSourceTextRunProps const>(props);

  if (newViewProps.text != oldViewProps.text) {
    NSString *text = [NSString stringWithUTF8String:newViewProps.text.c_str()];
    _text = text;
  }

  [super updateProps:props oldProps:oldProps];
}

+ (BOOL)shouldBeRecycled {
  return NO;
}

Class<RCTComponentViewProtocol> MangalSourceTextRunCls(void) {
  return MangalSourceTextRun.class;
}

@end
