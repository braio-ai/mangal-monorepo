#import <React/RCTUIManager.h>
#import <React/RCTViewManager.h>

@interface MangalSourceTextManager : RCTViewManager
@end

@implementation MangalSourceTextManager

RCT_EXPORT_MODULE(MangalSourceText)

- (UIView *)view {
  return [[UIView alloc] init];
}

@end

@interface MangalSourceTextRunManager : RCTViewManager
@end

@implementation MangalSourceTextRunManager

RCT_EXPORT_MODULE(MangalSourceTextRun)

- (UIView *)view {
  return nil;
}

@end
