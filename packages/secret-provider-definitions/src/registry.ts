import { makeSecretProviderDefinitionRegistry } from "@mangal/secret-provider-core/shared/definition";
import * as OnePassword from "@mangal/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
